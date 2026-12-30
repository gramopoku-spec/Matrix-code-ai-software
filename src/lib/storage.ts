import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase';
import { clampString } from './builderUtils';
import type {
  BuilderProject,
  CodeBundle,
  CodeFragment,
  ProjectCategory,
  ProjectMessage,
  UserProfile,
} from '../types';

const LOCAL_PROJECTS_KEY = 'matrix_code_local_projects_v1';
const LOCAL_MESSAGES_KEY = 'matrix_code_local_messages_v1';
const LOCAL_FRAGMENTS_KEY = 'matrix_code_local_fragments_v1';
const LOCAL_CREDITS_KEY = 'matrix_code_local_credits_v1';

export const DEFAULT_STARTER_CREDITS = 50;

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors gracefully
  }
}

// ---------------- Local Storage (Guest Workspace) ----------------

export function getLocalCredits(): { used: number; limit: number } {
  return readJson<{ used: number; limit: number }>(LOCAL_CREDITS_KEY, {
    used: 0,
    limit: DEFAULT_STARTER_CREDITS,
  });
}

export function incrementLocalCredits(amount = 1): { used: number; limit: number } {
  const current = getLocalCredits();
  const next = {
    used: Math.min(current.limit, current.used + amount),
    limit: current.limit,
  };
  writeJson(LOCAL_CREDITS_KEY, next);
  return next;
}

export function loadLocalProjects(): BuilderProject[] {
  return readJson<BuilderProject[]>(LOCAL_PROJECTS_KEY, []).sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt)
  );
}

export function saveLocalProjectBundle(
  project: BuilderProject,
  messages: ProjectMessage[],
  fragments: CodeFragment[]
): void {
  const projects = loadLocalProjects().filter((p) => p.id !== project.id);
  writeJson(LOCAL_PROJECTS_KEY, [{ ...project, source: 'local' }, ...projects]);

  const allMsgs = readJson<Record<string, ProjectMessage[]>>(LOCAL_MESSAGES_KEY, {});
  allMsgs[project.id] = messages;
  writeJson(LOCAL_MESSAGES_KEY, allMsgs);

  const allFrags = readJson<Record<string, CodeFragment[]>>(LOCAL_FRAGMENTS_KEY, {});
  allFrags[project.id] = fragments;
  writeJson(LOCAL_FRAGMENTS_KEY, allFrags);
}

export function loadLocalProjectData(projectId: string): {
  messages: ProjectMessage[];
  fragments: CodeFragment[];
} {
  const allMsgs = readJson<Record<string, ProjectMessage[]>>(LOCAL_MESSAGES_KEY, {});
  const allFrags = readJson<Record<string, CodeFragment[]>>(LOCAL_FRAGMENTS_KEY, {});
  return {
    messages: allMsgs[projectId] ?? [],
    fragments: allFrags[projectId] ?? [],
  };
}

export function deleteLocalProject(projectId: string): void {
  const projects = loadLocalProjects().filter((p) => p.id !== projectId);
  writeJson(LOCAL_PROJECTS_KEY, projects);

  const allMsgs = readJson<Record<string, ProjectMessage[]>>(LOCAL_MESSAGES_KEY, {});
  delete allMsgs[projectId];
  writeJson(LOCAL_MESSAGES_KEY, allMsgs);

  const allFrags = readJson<Record<string, CodeFragment[]>>(LOCAL_FRAGMENTS_KEY, {});
  delete allFrags[projectId];
  writeJson(LOCAL_FRAGMENTS_KEY, allFrags);
}

// ---------------- Firestore (Verified Google Account Sync) ----------------

export async function ensureCloudUserProfile(user: User): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: String(data.uid),
        displayName: String(data.displayName),
        email: String(data.email),
        plan: data.plan as UserProfile['plan'],
        creditsUsed: Number(data.creditsUsed ?? 0),
        creditsLimit: Number(data.creditsLimit ?? DEFAULT_STARTER_CREDITS),
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      };
    }

    const displayName = clampString((user.displayName || user.email?.split('@')[0] || 'Builder').trim(), 120);
    const email = clampString((user.email || '').trim(), 200);
    await setDoc(ref, {
      uid: user.uid,
      displayName,
      email,
      plan: 'starter',
      creditsUsed: 0,
      creditsLimit: DEFAULT_STARTER_CREDITS,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const now = new Date().toISOString();
    return {
      uid: user.uid,
      displayName,
      email,
      plan: 'starter',
      creditsUsed: 0,
      creditsLimit: DEFAULT_STARTER_CREDITS,
      createdAt: now,
      updatedAt: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function consumeCloudCredit(profile: UserProfile, amount = 1): Promise<UserProfile> {
  const path = `users/${profile.uid}`;
  const nextUsed = Math.min(profile.creditsLimit, profile.creditsUsed + amount);
  if (nextUsed === profile.creditsUsed) return profile;
  try {
    await updateDoc(doc(db, 'users', profile.uid), {
      creditsUsed: nextUsed,
      updatedAt: serverTimestamp(),
    });
    return {
      ...profile,
      creditsUsed: nextUsed,
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateCloudDisplayName(
  profile: UserProfile,
  displayName: string
): Promise<UserProfile> {
  const path = `users/${profile.uid}`;
  const cleanName = clampString(displayName.trim() || profile.displayName, 120);
  try {
    await updateDoc(doc(db, 'users', profile.uid), {
      displayName: cleanName,
      updatedAt: serverTimestamp(),
    });
    return {
      ...profile,
      displayName: cleanName,
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchCloudProjects(uid: string): Promise<BuilderProject[]> {
  const path = 'projects';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: String(data.id),
          ownerId: String(data.ownerId),
          name: String(data.name),
          description: String(data.description ?? ''),
          category: (data.category as ProjectCategory) || 'landing',
          activeFragmentId: String(data.activeFragmentId ?? ''),
          messageCount: Number(data.messageCount ?? 0),
          createdAt: toIsoString(data.createdAt),
          updatedAt: toIsoString(data.updatedAt),
          source: 'cloud' as const,
        };
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createCloudProjectWithInitialState(
  project: Omit<BuilderProject, 'createdAt' | 'updatedAt' | 'source'>,
  messages: Omit<ProjectMessage, 'createdAt'>[],
  fragment?: Omit<CodeFragment, 'createdAt'>
): Promise<void> {
  const path = `projects/${project.id}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'projects', project.id), {
      id: clampString(project.id, 128),
      ownerId: clampString(project.ownerId, 128),
      name: clampString(project.name.trim() || 'Untitled Project', 100),
      description: clampString(project.description.trim(), 320),
      category: project.category,
      activeFragmentId: clampString(project.activeFragmentId, 128),
      messageCount: Math.min(5000, Math.max(0, project.messageCount)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (fragment) {
      batch.set(doc(db, 'projects', project.id, 'fragments', fragment.id), {
        id: clampString(fragment.id, 128),
        ownerId: clampString(fragment.ownerId, 128),
        title: clampString(fragment.title.trim() || 'Initial Build', 120),
        summary: clampString(fragment.summary.trim(), 600),
        version: Math.min(1000, Math.max(1, fragment.version)),
        htmlContent: clampString(fragment.htmlContent, 120000),
        cssContent: clampString(fragment.cssContent, 60000),
        jsContent: clampString(fragment.jsContent, 80000),
        createdAt: serverTimestamp(),
      });
    }

    for (const msg of messages) {
      batch.set(doc(db, 'projects', project.id, 'messages', msg.id), {
        id: clampString(msg.id, 128),
        ownerId: clampString(msg.ownerId, 128),
        role: msg.role,
        content: clampString(msg.content.trim() || 'Updated', 12000),
        fragmentId: clampString(msg.fragmentId, 128),
        createdAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function appendCloudTurn(
  projectId: string,
  userMessage: Omit<ProjectMessage, 'createdAt'>,
  assistantMessage: Omit<ProjectMessage, 'createdAt'>,
  fragment: Omit<CodeFragment, 'createdAt'>,
  nextMessageCount: number
): Promise<void> {
  const path = `projects/${projectId}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'projects', projectId, 'fragments', fragment.id), {
      id: clampString(fragment.id, 128),
      ownerId: clampString(fragment.ownerId, 128),
      title: clampString(fragment.title.trim() || 'Updated Build', 120),
      summary: clampString(fragment.summary.trim(), 600),
      version: Math.min(1000, Math.max(1, fragment.version)),
      htmlContent: clampString(fragment.htmlContent, 120000),
      cssContent: clampString(fragment.cssContent, 60000),
      jsContent: clampString(fragment.jsContent, 80000),
      createdAt: serverTimestamp(),
    });
    batch.set(doc(db, 'projects', projectId, 'messages', userMessage.id), {
      id: clampString(userMessage.id, 128),
      ownerId: clampString(userMessage.ownerId, 128),
      role: userMessage.role,
      content: clampString(userMessage.content.trim(), 12000),
      fragmentId: clampString(userMessage.fragmentId, 128),
      createdAt: serverTimestamp(),
    });
    batch.set(doc(db, 'projects', projectId, 'messages', assistantMessage.id), {
      id: clampString(assistantMessage.id, 128),
      ownerId: clampString(assistantMessage.ownerId, 128),
      role: assistantMessage.role,
      content: clampString(assistantMessage.content.trim(), 12000),
      fragmentId: clampString(assistantMessage.fragmentId, 128),
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'projects', projectId), {
      activeFragmentId: clampString(fragment.id, 128),
      messageCount: Math.min(5000, Math.max(0, nextMessageCount)),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateCloudFragmentCode(
  projectId: string,
  fragmentId: string,
  files: CodeBundle,
  summary: string
): Promise<void> {
  const path = `projects/${projectId}/fragments/${fragmentId}`;
  try {
    await updateDoc(doc(db, 'projects', projectId, 'fragments', fragmentId), {
      htmlContent: clampString(files.htmlContent, 120000),
      cssContent: clampString(files.cssContent, 60000),
      jsContent: clampString(files.jsContent, 80000),
      summary: clampString(summary, 600),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function setCloudActiveFragment(projectId: string, fragmentId: string): Promise<void> {
  const path = `projects/${projectId}`;
  try {
    await updateDoc(doc(db, 'projects', projectId), {
      activeFragmentId: clampString(fragmentId, 128),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function renameCloudProject(
  projectId: string,
  name: string,
  description: string,
  category: ProjectCategory
): Promise<void> {
  const path = `projects/${projectId}`;
  try {
    await updateDoc(doc(db, 'projects', projectId), {
      name: clampString(name.trim() || 'Untitled Project', 100),
      description: clampString(description.trim(), 320),
      category,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function loadCloudProjectDetails(projectId: string): Promise<{
  messages: ProjectMessage[];
  fragments: CodeFragment[];
}> {
  const msgPath = `projects/${projectId}/messages`;
  const fragPath = `projects/${projectId}/fragments`;
  try {
    const [msgSnap, fragSnap] = await Promise.all([
      getDocs(query(collection(db, msgPath), orderBy('createdAt', 'asc'), limit(100))),
      getDocs(query(collection(db, fragPath), orderBy('version', 'asc'), limit(50))),
    ]);

    const messages: ProjectMessage[] = msgSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id),
        ownerId: String(data.ownerId),
        role: data.role === 'user' ? 'user' : 'assistant',
        content: String(data.content),
        fragmentId: String(data.fragmentId ?? ''),
        createdAt: toIsoString(data.createdAt),
      };
    });

    const fragments: CodeFragment[] = fragSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id),
        ownerId: String(data.ownerId),
        title: String(data.title),
        summary: String(data.summary ?? ''),
        version: Number(data.version ?? 1),
        htmlContent: String(data.htmlContent ?? ''),
        cssContent: String(data.cssContent ?? ''),
        jsContent: String(data.jsContent ?? ''),
        createdAt: toIsoString(data.createdAt),
      };
    });

    return { messages, fragments };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, msgPath);
  }
}

export async function deleteCloudProject(projectId: string): Promise<void> {
  const path = `projects/${projectId}`;
  try {
    const [msgSnap, fragSnap] = await Promise.all([
      getDocs(query(collection(db, 'projects', projectId, 'messages'), limit(100))),
      getDocs(query(collection(db, 'projects', projectId, 'fragments'), limit(50))),
    ]);
    const batch = writeBatch(db);
    msgSnap.docs.forEach((d) => batch.delete(d.ref));
    fragSnap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, 'projects', projectId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteSingleCloudFragment(projectId: string, fragmentId: string): Promise<void> {
  const path = `projects/${projectId}/fragments/${fragmentId}`;
  try {
    await deleteDoc(doc(db, 'projects', projectId, 'fragments', fragmentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
