import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  EnquiryDocument,
  EnquiryStatus,
  PlatformConfig,
  PlanType,
  SiteDocument,
  SiteStatus,
  UserAccount,
} from '../types/webixo';
import { sanitizeSitePayload } from './webixo-logic';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export const BOOTSTRAPPED_ADMIN_EMAIL = 'dm8115589@gmail.com';

export function isBootstrappedAdminUser(user: User | null): boolean {
  return Boolean(
    user && user.emailVerified && user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL
  );
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  await ensureUserProfile(result.user);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

function toIsoString(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') {
    return value;
  }
  return new Date().toISOString();
}

export async function ensureUserProfile(user: User): Promise<UserAccount | null> {
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: String(data.uid),
        displayName: String(data.displayName),
        email: String(data.email),
        photoURL: typeof data.photoURL === 'string' ? data.photoURL : undefined,
        plan: data.plan === 'pro' ? 'pro' : 'free',
        role: data.role === 'admin' ? 'admin' : 'user',
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      };
    }

    const payload = {
      uid: user.uid,
      displayName: (user.displayName || user.email?.split('@')[0] || 'Webixo User').slice(0, 100),
      email: (user.email || 'user@webixo.in').slice(0, 160),
      photoURL: (user.photoURL || '').slice(0, 500),
      plan: 'free' as const,
      role: 'user' as const,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
    const now = new Date().toISOString();
    return {
      uid: payload.uid,
      displayName: payload.displayName,
      email: payload.email,
      photoURL: payload.photoURL,
      plan: 'free',
      role: isBootstrappedAdminUser(user) ? 'admin' : 'user',
      createdAt: now,
      updatedAt: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchPlatformConfigFromFirestore(): Promise<PlatformConfig | null> {
  const path = 'platformConfig/global';
  try {
    const snap = await getDoc(doc(db, 'platformConfig', 'global'));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      footerPrefix: String(d.footerPrefix ?? ''),
      anchorVariations: Array.isArray(d.anchorVariations) ? d.anchorVariations.map(String) : ['Webixo'],
      targetUrl: String(d.targetUrl ?? 'https://marketersinanvk.in'),
      linkRel: d.linkRel === 'noopener' ? 'noopener' : 'dofollow',
      promoEnabled: Boolean(d.promoEnabled),
      promoHeadline: String(d.promoHeadline ?? ''),
      promoBody: String(d.promoBody ?? ''),
      promoCtaLabel: String(d.promoCtaLabel ?? ''),
      promoCtaUrl: String(d.promoCtaUrl ?? 'https://marketersinanvk.in'),
      updatedAt: toIsoString(d.updatedAt),
    };
  } catch {
    return null;
  }
}

export async function savePlatformConfigToFirestore(config: PlatformConfig): Promise<void> {
  const path = 'platformConfig/global';
  try {
    await setDoc(doc(db, 'platformConfig', 'global'), {
      footerPrefix: config.footerPrefix.slice(0, 160),
      anchorVariations: config.anchorVariations
        .map((v) => v.trim().slice(0, 80))
        .filter(Boolean)
        .slice(0, 10),
      targetUrl: config.targetUrl.trim().slice(0, 240),
      linkRel: config.linkRel,
      promoEnabled: Boolean(config.promoEnabled),
      promoHeadline: config.promoHeadline.slice(0, 140),
      promoBody: config.promoBody.slice(0, 280),
      promoCtaLabel: config.promoCtaLabel.slice(0, 60),
      promoCtaUrl: config.promoCtaUrl.slice(0, 240),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function hydrateSiteDoc(id: string, data: Record<string, unknown>): SiteDocument {
  return {
    id,
    ownerId: String(data.ownerId ?? ''),
    ownerName: String(data.ownerName ?? 'Webixo Creator'),
    slug: String(data.slug ?? id),
    template:
      typeof data.template === 'string' &&
      (data.template === 'universal' ||
        data.template === 'jewelry' ||
        data.template === 'marketer' ||
        data.template === 'designer' ||
        data.template === 'agency' ||
        data.template === 'restaurant' ||
        data.template === 'coach' ||
        data.template === 'ecommerce' ||
        data.template === 'business' ||
        data.template === 'portfolio')
        ? data.template
        : 'portfolio',
    status:
      data.status === 'published' || data.status === 'suspended'
        ? data.status
        : 'draft',
    plan: data.plan === 'pro' ? 'pro' : 'free',
    customDomain: String(data.customDomain ?? ''),
    theme: data.theme as SiteDocument['theme'],
    seo: data.seo as SiteDocument['seo'],
    profile: data.profile as SiteDocument['profile'],
    items: Array.isArray(data.items) ? (data.items as SiteDocument['items']) : [],
    customSections: Array.isArray(data.customSections)
      ? (data.customSections as SiteDocument['customSections'])
      : [],
    testimonials: Array.isArray(data.testimonials)
      ? (data.testimonials as SiteDocument['testimonials'])
      : [],
    pageViews: typeof data.pageViews === 'number' ? data.pageViews : 0,
    whatsappClicks: typeof data.whatsappClicks === 'number' ? data.whatsappClicks : 0,
    wordCount: typeof data.wordCount === 'number' ? data.wordCount : 0,
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

export async function fetchPublishedSitesFromFirestore(): Promise<SiteDocument[]> {
  const path = 'sites';
  try {
    const q = query(
      collection(db, path),
      where('status', '==', 'published'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => hydrateSiteDoc(d.id, d.data()));
  } catch {
    return [];
  }
}

export async function fetchSiteBySlugFromFirestore(slug: string): Promise<SiteDocument | null> {
  try {
    const snap = await getDoc(doc(db, 'sites', slug));
    if (!snap.exists()) return null;
    return hydrateSiteDoc(snap.id, snap.data());
  } catch {
    return null;
  }
}

export async function fetchUserSitesFromFirestore(uid: string): Promise<SiteDocument[]> {
  const path = 'sites';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => hydrateSiteDoc(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllSitesAdminFromFirestore(): Promise<SiteDocument[]> {
  const path = 'sites';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => hydrateSiteDoc(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllUsersAdminFromFirestore(): Promise<UserAccount[]> {
  const path = 'users';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: String(data.uid ?? d.id),
        displayName: String(data.displayName ?? 'User'),
        email: String(data.email ?? ''),
        photoURL: typeof data.photoURL === 'string' ? data.photoURL : undefined,
        plan: data.plan === 'pro' ? 'pro' : 'free',
        role: data.role === 'admin' ? 'admin' : 'user',
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveSiteToFirestore(
  rawSite: SiteDocument,
  isNew: boolean
): Promise<void> {
  const site = sanitizeSitePayload(rawSite);
  const path = `sites/${site.slug}`;
  const ref = doc(db, 'sites', site.slug);

  try {
    if (isNew) {
      await setDoc(ref, {
        ...site,
        plan: 'free',
        customDomain: '',
        pageViews: 0,
        whatsappClicks: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        ownerName: site.ownerName,
        template: site.template,
        status: site.status,
        customDomain: site.customDomain,
        theme: site.theme,
        seo: site.seo,
        profile: site.profile,
        items: site.items,
        customSections: site.customSections ?? [],
        testimonials: site.testimonials,
        wordCount: site.wordCount,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function moderateSiteInFirestore(
  siteSlug: string,
  patch: { status?: SiteStatus; plan?: PlanType }
): Promise<void> {
  const path = `sites/${siteSlug}`;
  try {
    await updateDoc(doc(db, 'sites', siteSlug), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function incrementSiteMetricInFirestore(
  siteSlug: string,
  metric: 'pageViews' | 'whatsappClicks'
): Promise<void> {
  try {
    await updateDoc(doc(db, 'sites', siteSlug), {
      [metric]: increment(1),
    });
  } catch {
    // Non-blocking for showcase/local-only sites not yet stored in Firestore
  }
}

export async function submitEnquiryToFirestore(
  siteId: string,
  enquiry: { senderName: string; senderEmail: string; message: string }
): Promise<string> {
  const id = `enq-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const path = `sites/${siteId}/enquiries/${id}`;
  try {
    await setDoc(doc(db, 'sites', siteId, 'enquiries', id), {
      siteId,
      senderName: enquiry.senderName.trim().slice(0, 100),
      senderEmail: enquiry.senderEmail.trim().slice(0, 160),
      message: enquiry.message.trim().slice(0, 2000),
      status: 'new',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchSiteEnquiriesFromFirestore(
  siteId: string
): Promise<EnquiryDocument[]> {
  const path = `sites/${siteId}/enquiries`;
  try {
    const q = query(
      collection(db, 'sites', siteId, 'enquiries'),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        siteId: String(data.siteId ?? siteId),
        senderName: String(data.senderName ?? ''),
        senderEmail: String(data.senderEmail ?? ''),
        message: String(data.message ?? ''),
        status:
          data.status === 'replied' || data.status === 'archived'
            ? data.status
            : 'new',
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateEnquiryStatusInFirestore(
  siteId: string,
  enquiryId: string,
  status: EnquiryStatus
): Promise<void> {
  const path = `sites/${siteId}/enquiries/${enquiryId}`;
  try {
    await updateDoc(doc(db, 'sites', siteId, 'enquiries', enquiryId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteEnquiryFromFirestore(
  siteId: string,
  enquiryId: string
): Promise<void> {
  const path = `sites/${siteId}/enquiries/${enquiryId}`;
  try {
    await deleteDoc(doc(db, 'sites', siteId, 'enquiries', enquiryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
