export type LandingLanguage = 'en' | 'it' | 'es';
export type LandingPageState = 'draft' | 'published';

export interface LandingPageSections {
  hero?: boolean;
  features?: boolean;
  howItWorks?: boolean;
  workWithUs?: boolean;
  showcase?: boolean;
  about?: boolean;
  cta?: boolean;
  contact?: boolean;
  footer?: boolean;
}

export interface LandingPageLinks {
  storeUrl?: string;
  socialLinks?: {
    facebook?: string;
    instagram?: string;
    whatsapp?: string;
  };
  workWithUsWhatsappMessages?: {
    zoneManager?: string;
    rider?: string;
    partner?: string;
  };
}

export interface LandingPageAboutStats {
  events?: string;
  clients?: string;
  years?: string;
}

export interface LandingPageTextStyle {
  color?: string;
  fontFamily?: string;
  fontSize?: string;
  fontWeight?: string;
}

export interface LandingPageAssets {
  logoText?: string;
  logoImageUrl?: string;
  navbarBackground?: string;
  heroSlides?: string[];
  featureImages?: Record<string, string>;
  jobImages?: Record<string, string>;
  showcaseImages?: Record<string, string>;
  aboutImage?: string;
  aboutStats?: LandingPageAboutStats;
  textStyles?: Record<string, LandingPageTextStyle>;
}

export interface LandingPageContact {
  phoneDisplay?: string;
  phoneHref?: string;
  whatsappNumber?: string;
  footerWhatsappNumber?: string;
  emailDisplay?: string;
  emailHref?: string;
  countryText?: string;
  addressDetail?: string;
}

 export interface LandingPageTheme {
   font?: string;
   palette?: string;
   pageBackground?: string;
 }

export interface LandingPageContent {
  translations?: Partial<Record<LandingLanguage, any>>;
  assets?: LandingPageAssets;
  contact?: LandingPageContact;
  sections?: LandingPageSections;
  links?: LandingPageLinks;
  theme?: LandingPageTheme;
  maintenanceMode?: boolean;
}

export interface LandingPageDoc {
  slug: string;
  title?: string;
  draft?: LandingPageContent;
  published?: LandingPageContent;
  createdAt?: string;
  createdBy?: string | null;
  updatedAt?: string;
  updatedBy?: string | null;
  publishedAt?: string;
  publishedBy?: string | null;
}

export interface LandingPageWriteMeta {
  userId?: string;
  userEmail?: string;
  title?: string;
}

let db: any = null;

const initializeFirestore = async () => {
  if (db) return db;

  const { getApp } = await import('firebase/app');

  let app;
  try {
    app = getApp();
  } catch {
    const { initializeFirebase } = await import('./firebaseAuth');
    await initializeFirebase();
    app = getApp();
  }

  const { getFirestore } = await import('firebase/firestore');
  db = getFirestore(app);

  return db;
};

const resolveActor = (meta?: LandingPageWriteMeta) => meta?.userEmail || meta?.userId || null;

export const listLandingPages = async (): Promise<LandingPageDoc[]> => {
  const firestore = await initializeFirestore();
  const { collection, getDocs } = await import('firebase/firestore');

  const snapshot = await getDocs(collection(firestore, 'landingPages'));

  const pages: LandingPageDoc[] = snapshot.docs.map((docSnap) => {
    const data = docSnap.data() as any;
    return { ...(data || {}), slug: docSnap.id } as LandingPageDoc;
  });

  pages.sort((a, b) => (a.slug || '').localeCompare(b.slug || ''));

  return pages;
};

export const getLandingPage = async (slug: string): Promise<LandingPageDoc | null> => {
  const firestore = await initializeFirestore();
  const { doc, getDoc } = await import('firebase/firestore');

  const pageRef = doc(firestore, 'landingPages', slug);
  const pageSnap = await getDoc(pageRef);

  if (!pageSnap.exists()) return null;

  const data = pageSnap.data() as any;
  return { ...(data || {}), slug } as LandingPageDoc;
};

export const getLandingPageContent = async (
  slug: string,
  state: LandingPageState
): Promise<LandingPageContent | null> => {
  const page = await getLandingPage(slug);
  if (!page) return null;

  return (state === 'draft' ? page.draft : page.published) || null;
};

export const saveLandingPageDraft = async (
  slug: string,
  draft: LandingPageContent,
  meta?: LandingPageWriteMeta
): Promise<void> => {
  const firestore = await initializeFirestore();
  const { doc, getDoc, setDoc } = await import('firebase/firestore');

  const pageRef = doc(firestore, 'landingPages', slug);
  const existing = await getDoc(pageRef);

  const now = new Date().toISOString();
  const actor = resolveActor(meta);

  const payload: any = {
    slug,
    title: meta?.title || slug,
    draft,
    updatedAt: now,
    updatedBy: actor,
  };

  if (!existing.exists()) {
    payload.createdAt = now;
    payload.createdBy = actor;
  }

  await setDoc(pageRef, payload, { merge: true });
};

export const publishLandingPage = async (slug: string, meta?: LandingPageWriteMeta): Promise<void> => {
  const firestore = await initializeFirestore();
  const { doc, getDoc, updateDoc } = await import('firebase/firestore');

  const pageRef = doc(firestore, 'landingPages', slug);
  const pageSnap = await getDoc(pageRef);

  if (!pageSnap.exists()) {
    throw new Error('Landing page not found');
  }

  const data = pageSnap.data() as any;
  if (!data?.draft) {
    throw new Error('No draft to publish');
  }

  const now = new Date().toISOString();
  const actor = resolveActor(meta);

  await updateDoc(pageRef, {
    published: data.draft,
    publishedAt: now,
    publishedBy: actor,
    updatedAt: now,
    updatedBy: actor,
  });
};

export const subscribeLandingPageContent = async (
  slug: string,
  state: LandingPageState,
  callback: (content: LandingPageContent | null) => void
): Promise<() => void> => {
  const firestore = await initializeFirestore();
  const { doc, onSnapshot } = await import('firebase/firestore');

  const pageRef = doc(firestore, 'landingPages', slug);
  return onSnapshot(pageRef, (snap) => {
    if (!snap.exists()) {
      callback(null);
      return;
    }

    const data = snap.data() as any;
    const content = (state === 'draft' ? data?.draft : data?.published) || null;
    callback(content);
  });
};
