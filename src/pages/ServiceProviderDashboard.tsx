import { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { 
  Wrench, DollarSign, Clock, MapPin,
  LogOut, Star, CheckCircle, X,
  Plus, Trash2, Settings, Package, Eye, User, UserX,
  TrendingUp, Store, Globe, ChevronDown, Wallet, CreditCard, ShoppingCart
} from 'lucide-react';
import { getAuth, signOut, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, updateDoc, onSnapshot, collection, addDoc, getDocs, deleteDoc, query, where, orderBy } from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { getFirebaseApp } from '../config/firebase';
import { useLanguage } from '../i18n/LanguageContext';
import { LanguageSettingsRow } from '../components/LanguageSelector';
import ServicePreview from '../components/ServicePreview';
import ServiceProviderNotificationsFAB from '../components/ServiceProviderNotificationsFAB';
import ImageUpload from '../components/ImageUpload';
import { setDoc } from 'firebase/firestore';

// Lazy load della mappa per performance
const CoverageMap = lazy(() => import('../components/CoverageMap'));

interface Zone {
  id: string;
  name: string;
  city?: string;
}

interface ServiceProviderData {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  serviceName: string;
  serviceType: string;
  customServiceType?: string;
  serviceDescription?: string;
  businessAddress?: string;
  hourlyRate?: number;
  isOccasional: boolean;
  acceptsCash: boolean;
  zoneName?: string;
  zoneId?: string;
  isActive: boolean;
  rating?: number;
  totalJobs?: number;
  totalEarnings?: number;
  profilePhoto?: string;
  heroImage?: string;
  heroImages?: string[]; // Up to 3 hero images for slider
  cardImage?: string;
  createdAt?: any;
  // Coverage area fields
  customCity?: string;
  customProvince?: string;
  coverageRadius?: number;
  latitude?: number;
  longitude?: number;
  // Privacy settings
  showPhone?: boolean;
  showWhatsApp?: boolean;
  showEmail?: boolean;
  instagramUrl?: string;
  facebookUrl?: string;
  showInstagram?: boolean;
  showFacebook?: boolean;
  // Stripe
  stripeAccountId?: string;
  stripeOnboardingComplete?: boolean;
  // Delivery products
  hasDeliveryProducts?: boolean;
}

interface ServiceListing {
  id: string;
  title: string;
  description: string;
  price: number;
  priceType: 'hourly' | 'fixed' | 'starting_from';
  category: string;
  images: string[];
  videos: string[];
  isActive: boolean;
  createdAt: any;
  views?: number;
}

interface DeliveryProduct {
  id: string;
  name: string;
  description: string;
  price: number;
  originalPrice?: number;
  categoryId: string;
  isAvailable: boolean;
  isNew: boolean;
  isOffer: boolean;
  isForRent: boolean;
  image?: string;
  images?: string[];  // Up to 3 images
  videos?: string[];  // Up to 3 videos
}

interface ProductCategory {
  id: string;
  name: string;
  order: number;
}

export default function ServiceProviderDashboard() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [providerData, setProviderData] = useState<ServiceProviderData | null>(null);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [trialDaysRemaining, setTrialDaysRemaining] = useState<number>(15);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'mypage' | 'listings' | 'requests' | 'earnings' | 'categories' | 'prodotti' | 'settings'>('dashboard');
  
  // Service Listings
  const [listings, setListings] = useState<ServiceListing[]>([]);
  const [showAddListing, setShowAddListing] = useState(false);
  const [editingListing, setEditingListing] = useState<ServiceListing | null>(null);
  
  // Service Requests and Orders
  const [serviceRequests, setServiceRequests] = useState<any[]>([]);
  const [productOrders, setProductOrders] = useState<any[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [savingListing, setSavingListing] = useState(false);
  const [newListing, setNewListing] = useState({
    title: '',
    description: '',
    price: '',
    priceType: 'hourly' as 'hourly' | 'fixed' | 'starting_from',
    category: '',
    images: [] as string[],
    videos: [] as string[],
  });
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  
  // Delivery Products & Categories (only if hasDeliveryProducts is enabled)
  const [deliveryProducts, setDeliveryProducts] = useState<DeliveryProduct[]>([]);
  const [productCategories, setProductCategories] = useState<ProductCategory[]>([]);
  const [selectedProductCategory, setSelectedProductCategory] = useState<string>('');
  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<DeliveryProduct | null>(null);
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  // Coverage area states
  const [availableZones, setAvailableZones] = useState<Zone[]>([]);
  const [showZoneDropdown, setShowZoneDropdown] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  
  // Scheduling dialog
  const [showScheduleDialog, setShowScheduleDialog] = useState(false);
  const [schedulingRequest, setSchedulingRequest] = useState<any>(null);
  const [scheduleDate, setScheduleDate] = useState('');
  const [scheduleTime, setScheduleTime] = useState('09:00');
  
  // ETA dialog
  const [showEtaDialog, setShowEtaDialog] = useState(false);
  const [etaRequest, setEtaRequest] = useState<any>(null);
  const [etaMinutes, setEtaMinutes] = useState('30');
  
  // Sync activeTab with URL search params
  useEffect(() => {
    const tabFromUrl = searchParams.get('tab') as typeof activeTab;
    if (tabFromUrl && ['dashboard', 'mypage', 'listings', 'requests', 'earnings', 'categories', 'prodotti', 'settings'].includes(tabFromUrl)) {
      setActiveTab(tabFromUrl);
    }
  }, [searchParams]);

  // Listen for tab change events from FAB
  useEffect(() => {
    const handleTabChange = (event: CustomEvent) => {
      const tab = event.detail as typeof activeTab;
      if (['dashboard', 'mypage', 'listings', 'requests', 'earnings', 'settings'].includes(tab)) {
        setActiveTab(tab);
      }
    };
    
    window.addEventListener('service-provider-tab-change', handleTabChange as EventListener);
    return () => {
      window.removeEventListener('service-provider-tab-change', handleTabChange as EventListener);
    };
  }, []);

  useEffect(() => {
    const app = getFirebaseApp();
    const auth = getAuth(app);
    const db = getFirestore(app);

    const unsubAuth = onAuthStateChanged(auth, (user) => {
      if (!user) {
        navigate('/auth');
        return;
      }

      const unsubscribe = onSnapshot(doc(db, 'users', user.uid), (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (data.role !== 'service_provider') {
            navigate('/auth');
            return;
          }
          
          // Set user profile for header menu
          setUserProfile({
            firstName: data.firstName,
            lastName: data.lastName,
            email: data.email,
            photoURL: data.profilePhoto || data.photoURL,
          });
          
          const provider: ServiceProviderData = {
            id: docSnap.id,
            email: data.email || '',
            firstName: data.firstName || '',
            lastName: data.lastName || '',
            phone: data.phone || data.phoneNumber || '',
            serviceName: data.serviceName || '',
            serviceType: data.serviceType || '',
            customServiceType: data.customServiceType,
            serviceDescription: data.serviceDescription,
            businessAddress: data.businessAddress,
            hourlyRate: data.hourlyRate,
            isOccasional: data.isOccasional || false,
            acceptsCash: data.acceptsCash !== false,
            zoneName: data.zoneName,
            zoneId: data.zoneId,
            isActive: data.isActive !== false,
            rating: data.rating || 0,
            totalJobs: data.totalJobs || 0,
            totalEarnings: data.totalEarnings || 0,
            profilePhoto: data.profilePhoto,
            heroImage: data.heroImage,
            heroImages: data.heroImages || (data.heroImage ? [data.heroImage] : []),
            cardImage: data.cardImage,
            createdAt: data.createdAt,
            // Coverage area fields
            customCity: data.customCity,
            customProvince: data.customProvince,
            coverageRadius: data.coverageRadius || 10,
            latitude: data.latitude,
            longitude: data.longitude,
            // Delivery products
            hasDeliveryProducts: data.hasDeliveryProducts === true,
          };
          
          
          // Calculate trial days remaining (15 days from account creation)
          if (data.createdAt) {
            const createdDate = data.createdAt.toDate ? data.createdAt.toDate() : new Date(data.createdAt);
            const now = new Date();
            const trialEndDate = new Date(createdDate.getTime() + 15 * 24 * 60 * 60 * 1000);
            const daysRemaining = Math.ceil((trialEndDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
            setTrialDaysRemaining(Math.max(0, daysRemaining));
          }
          
          setProviderData(provider);
        }
        setLoading(false);
      });

      return () => unsubscribe();
    });

    return () => unsubAuth();
  }, [navigate]);

  // Load available zones
  useEffect(() => {
    const loadZones = async () => {
      try {
        const app = getFirebaseApp();
        const db = getFirestore(app);
        const zonesSnapshot = await getDocs(collection(db, 'zones'));
        const zonesData: Zone[] = [];
        zonesSnapshot.forEach((docSnap) => {
          const data = docSnap.data();
          zonesData.push({
            id: docSnap.id,
            name: data.name,
            city: data.city,
          });
        });
        setAvailableZones(zonesData);
      } catch (error) {
        console.error('Error loading zones:', error);
      }
    };
    loadZones();
  }, []);

  // Load service requests and product orders
  useEffect(() => {
    if (!providerData?.id) return;
    
    setLoadingRequests(true);
    const app = getFirebaseApp();
    const db = getFirestore(app);

    const toJsDate = (value: any): Date => {
      if (!value) return new Date();
      if (typeof value?.toDate === 'function') return value.toDate();
      if (value instanceof Date) return value;
      if (typeof value === 'number' || typeof value === 'string') {
        const d = new Date(value);
        return Number.isNaN(d.getTime()) ? new Date() : d;
      }
      if (typeof value?.seconds === 'number') {
        return new Date(value.seconds * 1000);
      }
      return new Date();
    };
    
    // Load service requests
    const requestsQuery = query(
      collection(db, 'serviceRequests'),
      where('providerId', '==', providerData.id),
      orderBy('createdAt', 'desc')
    );
    
    const unsubscribeRequests = onSnapshot(requestsQuery, (snapshot) => {
      const requestsData = snapshot.docs.map(doc => ({
        id: doc.id,
        type: 'service',
        ...doc.data(),
        createdAt: toJsDate(doc.data().createdAt),
      }));
      setServiceRequests(requestsData);
      setLoadingRequests(false);
    }, (error) => {
      console.error('Error loading service requests:', error);
      setLoadingRequests(false);
    });
    
    // Load product orders
    const ordersQuery = query(
      collection(db, 'orders'),
      where('serviceProviderId', '==', providerData.id),
      where('orderType', '==', 'service_provider'),
      orderBy('createdAt', 'desc')
    );
    
    const unsubscribeOrders = onSnapshot(ordersQuery, (snapshot) => {
      const ordersData = snapshot.docs.map(doc => ({
        id: doc.id,
        type: 'order',
        ...doc.data(),
        createdAt: toJsDate(doc.data().createdAt),
      }));
      setProductOrders(ordersData);
    }, (error) => {
      console.error('Error loading product orders:', error);
    });
    
    return () => {
      unsubscribeRequests();
      unsubscribeOrders();
    };
  }, [providerData?.id]);

  // Load product categories (only if hasDeliveryProducts is enabled)
  useEffect(() => {
    if (!providerData?.id || !providerData?.hasDeliveryProducts) return;
    
    const app = getFirebaseApp();
    const db = getFirestore(app);
    
    const q = query(
      collection(db, 'serviceProviders', providerData.id, 'categories'),
      orderBy('order', 'asc')
    );
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const categoriesData = snapshot.docs.map(doc => ({
        id: doc.id,
        name: doc.data().name,
        order: doc.data().order,
      }));
      setProductCategories(categoriesData);
    }, (error) => {
      console.error('Error loading categories:', error);
    });
    
    return () => unsubscribe();
  }, [providerData?.id, providerData?.hasDeliveryProducts]);

  // Load delivery products (only if hasDeliveryProducts is enabled)
  useEffect(() => {
    if (!providerData?.id || !providerData?.hasDeliveryProducts) return;
    
    const app = getFirebaseApp();
    const db = getFirestore(app);
    
    const q = query(
      collection(db, 'serviceProviders', providerData.id, 'products')
    );
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const productsData = snapshot.docs.map(doc => ({
        id: doc.id,
        name: doc.data().name,
        description: doc.data().description,
        price: doc.data().price,
        originalPrice: doc.data().originalPrice,
        categoryId: doc.data().categoryId,
        isAvailable: doc.data().isAvailable !== false,
        isNew: doc.data().isNew === true,
        isOffer: doc.data().isOffer === true,
        isForRent: doc.data().isForRent === true,
        image: doc.data().image,
        images: doc.data().images || [],
        videos: doc.data().videos || [],
      }));
      setDeliveryProducts(productsData);
    }, (error) => {
      console.error('Error loading products:', error);
    });
    
    return () => unsubscribe();
  }, [providerData?.id, providerData?.hasDeliveryProducts]);

  const handleLogout = async () => {
    try {
      const auth = getAuth();
      await signOut(auth);
      navigate('/auth');
    } catch (error) {
      console.error('Error logging out:', error);
    }
  };

  const getServiceTypeLabel = (type: string) => {
    // Use translation keys when available
    const serviceKey = `service${type.charAt(0).toUpperCase() + type.slice(1)}` as keyof typeof t.workWithUs;
    if (t.workWithUs[serviceKey]) {
      return t.workWithUs[serviceKey] as string;
    }
    const types: Record<string, string> = {
      plumber: t.workWithUs.servicePlumber || 'Idraulico',
      electrician: t.workWithUs.serviceElectrician || 'Elettricista',
      cleaner: t.workWithUs.serviceCleaner || 'Pulizie',
      gardener: t.workWithUs.serviceGardener || 'Giardinaggio',
      painter: t.workWithUs.servicePainter || 'Imbianchino',
      other: t.workWithUs.serviceOther || 'Altro',
    };
    return types[type] || type;
  };

  // Load service listings
  const loadListings = async () => {
    try {
      const app = getFirebaseApp();
      const db = getFirestore(app);
      const auth = getAuth(app);
      
      if (!auth.currentUser) return;
      
      const listingsQuery = query(
        collection(db, 'serviceListings'),
        where('providerId', '==', auth.currentUser.uid),
        orderBy('createdAt', 'desc')
      );
      
      const snapshot = await getDocs(listingsQuery);
      const listingsData: ServiceListing[] = [];
      snapshot.forEach((docSnap) => {
        listingsData.push({
          id: docSnap.id,
          ...docSnap.data(),
        } as ServiceListing);
      });
      
      setListings(listingsData);
    } catch (error) {
      console.error('Error loading listings:', error);
    }
  };

  // Add new service listing
  const handleAddListing = async () => {
    if (!newListing.title || !newListing.price) {
      alert((t.serviceProviderDashboard as any)?.fillRequiredFields || 'Please fill all required fields');
      return;
    }

    setSavingListing(true);
    try {
      const app = getFirebaseApp();
      const db = getFirestore(app);
      const auth = getAuth(app);

      if (!auth.currentUser) return;

      await addDoc(collection(db, 'serviceListings'), {
        providerId: auth.currentUser.uid,
        providerName: providerData?.serviceName || '',
        providerEmail: providerData?.email || '',
        title: newListing.title,
        description: newListing.description,
        price: parseFloat(newListing.price),
        priceType: newListing.priceType,
        category: providerData?.serviceType || newListing.category,
        images: newListing.images,
        videos: newListing.videos,
        isActive: true,
        createdAt: new Date(),
        zoneName: providerData?.zoneName || '',
        zoneId: providerData?.zoneId || '',
      });

      // Imposta isConfigured: true nel documento serviceProviders quando viene aggiunto il primo servizio
      const serviceProviderRef = doc(db, 'serviceProviders', auth.currentUser.uid);
      await updateDoc(serviceProviderRef, {
        isConfigured: true
      });

      setShowAddListing(false);
      setNewListing({
        title: '',
        description: '',
        price: '',
        priceType: 'hourly',
        category: '',
        images: [],
        videos: [],
      });
      loadListings();
    } catch (error) {
      console.error('Error adding listing:', error);
      alert(t.common.error || 'Errore durante il salvataggio');
    } finally {
      setSavingListing(false);
    }
  };

  // Delete listing
  const handleDeleteListing = async (listingId: string) => {
    if (!confirm(t.common.confirmDelete || 'Sei sicuro di voler eliminare questo annuncio?')) return;

    try {
      const app = getFirebaseApp();
      const db = getFirestore(app);
      await deleteDoc(doc(db, 'serviceListings', listingId));
      loadListings();
    } catch (error) {
      console.error('Error deleting listing:', error);
    }
  };

  // Upload listing image (max 3)
  const handleListingImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (newListing.images.length >= 3) {
      alert('Puoi caricare massimo 3 foto');
      return;
    }

    setUploadingImage(true);
    try {
      const app = getFirebaseApp();
      const storage = getStorage(app);
      const auth = getAuth(app);

      if (!auth.currentUser) return;

      const storageRef = ref(storage, `serviceListings/${auth.currentUser.uid}/${Date.now()}_${file.name}`);
      await uploadBytes(storageRef, file);
      const downloadURL = await getDownloadURL(storageRef);

      setNewListing(prev => ({
        ...prev,
        images: [...prev.images, downloadURL],
      }));
    } catch (error) {
      console.error('Error uploading image:', error);
    } finally {
      setUploadingImage(false);
    }
  };

  // Upload listing video (max 3, max 2 min each)
  const handleListingVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (newListing.videos.length >= 3) {
      alert('Puoi caricare massimo 3 video');
      return;
    }

    // Check video duration (max 2 minutes = 120 seconds)
    const video = document.createElement('video');
    video.preload = 'metadata';
    
    const checkDuration = new Promise<boolean>((resolve) => {
      video.onloadedmetadata = () => {
        window.URL.revokeObjectURL(video.src);
        if (video.duration > 120) {
          alert('Il video deve essere massimo 2 minuti');
          resolve(false);
        } else {
          resolve(true);
        }
      };
      video.onerror = () => resolve(false);
    });
    
    video.src = URL.createObjectURL(file);
    
    const isValid = await checkDuration;
    if (!isValid) return;

    // Check file size (max 100MB)
    if (file.size > 100 * 1024 * 1024) {
      alert('Il video deve essere massimo 100MB');
      return;
    }

    setUploadingVideo(true);
    try {
      const app = getFirebaseApp();
      const storage = getStorage(app);
      const auth = getAuth(app);

      if (!auth.currentUser) return;

      const storageRef = ref(storage, `serviceListings/${auth.currentUser.uid}/videos/${Date.now()}_${file.name}`);
      await uploadBytes(storageRef, file);
      const downloadURL = await getDownloadURL(storageRef);

      setNewListing(prev => ({
        ...prev,
        videos: [...prev.videos, downloadURL],
      }));
    } catch (error) {
      console.error('Error uploading video:', error);
      alert('Errore durante il caricamento del video');
    } finally {
      setUploadingVideo(false);
    }
  };

  // Load listings on mount
  useEffect(() => {
    if (providerData) {
      loadListings();
    }
  }, [providerData]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Caricamento...</p>
        </div>
      </div>
    );
  }

  if (!providerData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Dati non trovati</p>
          <button onClick={() => navigate('/auth')} className="mt-4 text-blue-600 hover:underline">
            Torna al login
          </button>
        </div>
      </div>
    );
  }

  // Toggle service active status
  const handleToggleActive = async () => {
    if (!providerData) return;
    try {
      const app = getFirebaseApp();
      const db = getFirestore(app);
      const auth = getAuth(app);
      const newState = !providerData.isActive;
      const userId = auth.currentUser?.uid || '';
      
      // Aggiorna sia users che serviceProviders
      await updateDoc(doc(db, 'users', userId), {
        isActive: newState,
        updatedAt: new Date(),
      });
      
      // Sincronizza con collection pubblica serviceProviders
      try {
        await updateDoc(doc(db, 'serviceProviders', userId), {
          isActive: newState,
          updatedAt: new Date(),
        });
      } catch (e) {
        // Se il documento non esiste in serviceProviders, crealo
        const { setDoc } = await import('firebase/firestore');
        await setDoc(doc(db, 'serviceProviders', userId), {
          serviceName: providerData.serviceName || '',
          serviceType: providerData.serviceType || '',
          customServiceType: providerData.customServiceType || '',
          serviceDescription: providerData.serviceDescription || '',
          hourlyRate: providerData.hourlyRate || null,
          businessAddress: providerData.businessAddress || '',
          email: providerData.email || '',
          firstName: providerData.firstName || '',
          lastName: providerData.lastName || '',
          phone: providerData.phone || '',
          zoneName: providerData.zoneName || '',
          zoneId: providerData.zoneId || '',
          profilePhoto: providerData.profilePhoto || '',
          cardImage: providerData.cardImage || '',
          heroImage: providerData.heroImage || '',
          isActive: newState,
          isApproved: true,
          rating: providerData.rating || 0,
          totalJobs: providerData.totalJobs || 0,
          totalEarnings: providerData.totalEarnings || 0,
          acceptsCash: providerData.acceptsCash !== false,
          isOccasional: providerData.isOccasional || false,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      }
    } catch (e) {
      console.error('Error toggling status:', e);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header - Service Provider Dashboard */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            {/* Left: Logo and Service Name */}
            <div className="flex items-center space-x-3">
              {providerData.profilePhoto ? (
                <img src={providerData.profilePhoto} alt={providerData.serviceName} className="w-12 h-12 rounded-full object-cover border-2 border-blue-200" />
              ) : (
                <img src="/icon.png" alt="Ibiza" className="w-12 h-12 rounded-full object-cover" />
              )}
              <div>
                <h1 className="text-xl font-bold text-gray-900">{providerData.serviceName || 'Il Mio Servizio'}</h1>
                <div className="flex items-center space-x-2 text-sm text-gray-500">
                  <span>⭐ {(providerData.rating || 0).toFixed(1)}</span>
                  <span>•</span>
                  <span>{providerData.totalJobs || 0} {(t.serviceProviderDashboard as any)?.jobs || 'jobs'}</span>
                </div>
              </div>
            </div>
            
            {/* Right: Status Toggle + Profile Menu */}
            <div className="flex items-center space-x-4">
              {/* Status Toggle */}
              <button 
                onClick={handleToggleActive}
                className={`flex items-center space-x-2 px-4 py-2 rounded-full transition-colors ${
                  providerData.isActive 
                    ? 'bg-green-100 text-green-700 hover:bg-green-200' 
                    : 'bg-red-100 text-red-700 hover:bg-red-200'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${providerData.isActive ? 'bg-green-500' : 'bg-red-500'}`} />
                <span className="font-medium">{providerData.isActive ? t.common.active : t.common.inactive}</span>
              </button>

              {/* Profile Menu */}
              <div className="relative">
                <button 
                  onClick={() => setShowProfileMenu(!showProfileMenu)}
                  className="flex items-center space-x-2 p-2 rounded-full hover:bg-gray-100"
                >
                  {userProfile?.photoURL ? (
                    <img src={userProfile.photoURL} alt="Profile" className="w-10 h-10 rounded-full object-cover" />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold">
                      {userProfile?.firstName?.[0] || 'U'}
                    </div>
                  )}
                </button>

                {showProfileMenu && (
                  <>
                    {/* Overlay per chiudere il menu */}
                    <div 
                      className="fixed inset-0 z-40" 
                      onClick={() => setShowProfileMenu(false)}
                    />
                    <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-lg border border-gray-100 py-2 z-50">
                      <div className="px-4 py-3 border-b border-gray-100">
                        <p className="font-medium text-gray-900">
                          {userProfile?.firstName} {userProfile?.lastName}
                        </p>
                        <p className="text-sm text-gray-500">{userProfile?.email}</p>
                      </div>
                      <button
                        onClick={() => {
                          setShowProfileMenu(false);
                          navigate('/profile');
                        }}
                        className="w-full flex items-center space-x-3 px-4 py-3 hover:bg-gray-50 text-left"
                      >
                        <User className="w-5 h-5 text-gray-500" />
                        <span className="text-gray-900">{t.restaurant.personalProfile || 'Profilo Personale'}</span>
                      </button>
                      <button
                        onClick={() => {
                          setShowProfileMenu(false);
                          setActiveTab('requests');
                        }}
                        className="w-full flex items-center space-x-3 px-4 py-3 hover:bg-gray-50 text-left"
                      >
                        <Package className="w-5 h-5 text-gray-500" />
                        <span className="text-gray-900">{t.restaurant.orderHistory || 'Storico Richieste'}</span>
                      </button>
                      <button
                        onClick={() => {
                          setShowProfileMenu(false);
                          setActiveTab('settings');
                        }}
                        className="w-full flex items-center space-x-3 px-4 py-3 hover:bg-gray-50 text-left"
                      >
                        <Settings className="w-5 h-5 text-gray-500" />
                        <span className="text-gray-900">{t.restaurant.businessSettings || 'Impostazioni Attività'}</span>
                      </button>
                      <hr className="my-2" />
                      <button
                        onClick={() => {
                          setShowProfileMenu(false);
                          navigate('/app');
                        }}
                        className="w-full flex items-center space-x-3 px-4 py-3 hover:bg-blue-50 text-left text-blue-600"
                      >
                        <User className="w-5 h-5" />
                        <span>🛒 Passa a Profilo Consumer</span>
                      </button>
                      <hr className="my-2" />
                      <button
                        onClick={() => {
                          setShowProfileMenu(false);
                          handleLogout();
                        }}
                        className="w-full flex items-center space-x-3 px-4 py-3 hover:bg-gray-50 text-left text-blue-600"
                      >
                        <LogOut className="w-5 h-5" />
                        <span>{t.restaurant.disconnect || 'Disconnetti'}</span>
                      </button>
                      <button
                        onClick={() => {
                          setShowProfileMenu(false);
                          if (confirm(t.restaurant.confirmDeleteAccount || 'Sei sicuro di voler eliminare il tuo account?')) {
                            // TODO: Implementare eliminazione account
                          }
                        }}
                        className="w-full flex items-center space-x-3 px-4 py-3 hover:bg-gray-50 text-left text-red-600"
                      >
                        <UserX className="w-5 h-5" />
                        <span>{t.restaurant.removeAccount || 'Elimina Account'}</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Tabs - Below header, not inside */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex space-x-8 overflow-x-auto">
            {[
              { id: 'dashboard', label: `📊 ${(t.serviceProviderDashboard as any)?.dashboard || 'Dashboard Servizi'}`, icon: TrendingUp },
              { id: 'mypage', label: `🏪 ${(t.serviceProviderDashboard as any)?.myPage || 'La Mia Pagina'}`, icon: Store },
              { id: 'listings', label: `📋 ${t.superuser.services || 'Servizi'}`, icon: Package },
              { id: 'requests', label: `🛍️ ${(t.serviceProviderDashboard as any)?.ordersAndServices || 'Ordini & Servizi'}`, icon: Package },
              { id: 'earnings', label: `💰 ${t.nav.earnings || 'Guadagni'}`, icon: DollarSign },
              ...(providerData?.hasDeliveryProducts ? [
                { id: 'categories', label: `📂 ${t.restaurant.categoriesManagement || 'Categorie'}`, icon: Package },
                { id: 'prodotti', label: `📦 ${t.restaurant.menuManagement || 'Prodotti'}`, icon: Package },
              ] : []),
              { id: 'settings', label: `⚙️ ${t.nav.settings}`, icon: Settings },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-4 px-2 border-b-2 font-medium text-sm transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* Trial Banner */}
            <div
              onClick={() => navigate('/subscription')}
              className={`mb-6 rounded-xl p-4 border cursor-pointer hover:shadow-md transition-shadow ${
                trialDaysRemaining <= 3
                  ? 'bg-gradient-to-r from-red-100 to-orange-100 border-red-200'
                  : 'bg-gradient-to-r from-purple-100 to-pink-100 border-purple-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    trialDaysRemaining <= 3 ? 'bg-red-500' : 'bg-purple-500'
                  }`}>
                    <span className="text-white text-lg">
                      {trialDaysRemaining <= 3 ? '⚠️' : '🎁'}
                    </span>
                  </div>
                  <div>
                    <p className={`font-semibold ${
                      trialDaysRemaining <= 3 ? 'text-red-800' : 'text-purple-800'
                    }`}>
                      {t.workWithUs.subscriptionTrial || 'Periodo di Prova'}
                    </p>
                    <p className={`text-sm ${
                      trialDaysRemaining <= 3 ? 'text-red-600' : 'text-purple-600'
                    }`}>
                      {trialDaysRemaining <= 3 
                        ? (t.workWithUs.subscribeNow || 'Abbonati ora per continuare')
                        : (t.workWithUs.manageSubscription || 'Gestisci abbonamento')}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`text-2xl font-bold ${
                    trialDaysRemaining <= 3 ? 'text-red-800' : 'text-purple-800'
                  }`}>
                    {trialDaysRemaining}
                  </p>
                  <p className={`text-xs ${
                    trialDaysRemaining <= 3 ? 'text-red-600' : 'text-purple-600'
                  }`}>
                    {t.workWithUs.daysRemaining || 'giorni rimasti'}
                  </p>
                </div>
              </div>
            </div>

            {/* Status Banner */}
            <div className={`rounded-xl p-4 ${providerData.isActive ? 'bg-green-50 border border-green-200' : 'bg-yellow-50 border border-yellow-200'}`}>
              <div className="flex items-center gap-3">
                <div className={`w-3 h-3 rounded-full ${providerData.isActive ? 'bg-green-500' : 'bg-yellow-500'}`} />
                <span className={`font-medium ${providerData.isActive ? 'text-green-700' : 'text-yellow-700'}`}>
                  {providerData.isActive ? ((t.serviceProviderDashboard as any)?.youAreActive || 'You are active and visible to customers') : ((t.serviceProviderDashboard as any)?.youArePaused || 'You are paused - you will not receive requests')}
                </span>
              </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-white rounded-xl shadow-sm p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                    <CheckCircle className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-gray-900">{providerData.totalJobs || 0}</p>
                    <p className="text-sm text-gray-500">{(t.serviceProviderDashboard as any)?.completedJobs || 'Completed jobs'}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-sm p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                    <DollarSign className="w-6 h-6 text-green-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-gray-900">€{(providerData.totalEarnings || 0).toFixed(2)}</p>
                    <p className="text-sm text-gray-500">{(t.serviceProviderDashboard as any)?.totalEarnings || 'Total earnings'}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-sm p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-yellow-100 rounded-xl flex items-center justify-center">
                    <Star className="w-6 h-6 text-yellow-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-gray-900">{(providerData.rating || 0).toFixed(1)}</p>
                    <p className="text-sm text-gray-500">{(t.serviceProviderDashboard as any)?.averageRating || 'Average rating'}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-sm p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                    <Clock className="w-6 h-6 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-gray-900">€{providerData.hourlyRate || '-'}/h</p>
                    <p className="text-sm text-gray-500">{(t.serviceProviderDashboard as any)?.hourlyRate || 'Hourly rate'}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Info */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-4">{(t.serviceProviderDashboard as any)?.serviceInfo || 'Service Information'}</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-center gap-3 text-gray-600">
                  <Wrench className="w-5 h-5 text-gray-400" />
                  <span>{getServiceTypeLabel(providerData.serviceType)}</span>
                  {providerData.isOccasional && (
                    <span className="px-2 py-1 text-xs bg-amber-100 text-amber-700 rounded-full">{(t.serviceProviderDashboard as any)?.occasional || 'Occasional'}</span>
                  )}
                </div>
                {providerData.businessAddress && (
                  <div className="flex items-center gap-3 text-gray-600">
                    <MapPin className="w-5 h-5 text-gray-400" />
                    <span>{providerData.businessAddress}</span>
                  </div>
                )}
                {providerData.zoneName && (
                  <div className="flex items-center gap-3 text-gray-600">
                    <MapPin className="w-5 h-5 text-gray-400" />
                    <span>Zona: {providerData.zoneName}</span>
                  </div>
                )}
                <div className="flex items-center gap-3 text-gray-600">
                  <DollarSign className="w-5 h-5 text-gray-400" />
                  <span>{providerData.acceptsCash ? ((t.serviceProviderDashboard as any)?.acceptsCash || 'Accepts cash') : ((t.serviceProviderDashboard as any)?.digitalPaymentsOnly || 'Digital payments only')}</span>
                </div>
              </div>
              {providerData.serviceDescription && (
                <div className="mt-4 pt-4 border-t">
                  <p className="text-gray-600">{providerData.serviceDescription}</p>
                </div>
              )}
            </div>

            {/* Coverage Map */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                  <Globe className="w-5 h-5 text-blue-600" />
                  {(t.serviceProviderDashboard as any)?.coverageArea || 'Coverage Area'}
                </h2>
                <div className="text-sm text-gray-500">
                  {(t.serviceProviderDashboard as any)?.coverageRadius || 'Radius'}: {providerData.coverageRadius || 10} km
                </div>
              </div>

              {/* Mappa con cerchio di copertura */}
              <div className="relative rounded-lg overflow-hidden border border-gray-200" style={{ height: '350px' }}>
                {(providerData.zoneName || providerData.customCity) ? (
                  <Suspense fallback={
                    <div className="h-full flex items-center justify-center bg-gray-100">
                      <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
                    </div>
                  }>
                    <CoverageMap
                      city={providerData.customCity}
                      province={providerData.customProvince}
                      zoneName={providerData.zoneName}
                      radiusKm={providerData.coverageRadius || 10}
                      restaurantName={providerData.serviceName}
                      isServiceProvider={true}
                    />
                  </Suspense>
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
                    <div className="text-center">
                      <Globe className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                      <p className="text-gray-500">{(t.serviceProviderDashboard as any)?.configureZone || 'Configure your coverage zone'}</p>
                      <button
                        onClick={() => setActiveTab('settings')}
                        className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                      >
                        {(t.serviceProviderDashboard as any)?.goToSettings || 'Go to Settings'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
              
              {/* Legenda */}
              {(providerData.zoneName || providerData.customCity) && (
                <div className="mt-3 flex items-center gap-4 text-sm text-gray-600">
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded-full border-2 border-blue-500 bg-blue-500/20"></div>
                    <span>{(t.serviceProviderDashboard as any)?.coverageArea || 'Coverage area'} ({providerData.coverageRadius || 10} km)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-blue-500 rounded-sm"></div>
                    <span>{(t.serviceProviderDashboard as any)?.yourPosition || 'Your position'}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Coming Soon */}
            <div className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl p-6 text-white">
              <h3 className="text-xl font-bold mb-2">🚀 {(t.serviceProviderDashboard as any)?.comingSoon || 'Coming Soon'}</h3>
              <p className="opacity-90">
                {(t.serviceProviderDashboard as any)?.comingSoonMessage || 'You will receive work requests directly here. You can accept, manage and complete jobs from your dashboard.'}
              </p>
            </div>
          </div>
        )}

        {/* My Page Tab - Service Preview */}
        {activeTab === 'mypage' && providerData && (
          <ServicePreview
            service={{
              id: providerData.id,
              name: providerData.serviceName,
              description: providerData.serviceDescription || '',
              serviceType: providerData.serviceType,
              rating: providerData.rating || 0,
              totalJobs: providerData.totalJobs || 0,
              hourlyRate: providerData.hourlyRate,
              heroImage: providerData.heroImage,
              heroImages: providerData.heroImages,
              cardImage: providerData.cardImage || providerData.profilePhoto,
              profilePhoto: providerData.profilePhoto,
              zoneName: providerData.zoneName,
            }}
            onUpdate={(data) => {
              // Update local state immediately for better UX
              setProviderData(prev => prev ? { ...prev, ...data } : null);
            }}
          />
        )}

        {/* Listings Tab - Service Announcements */}
        {activeTab === 'listings' && (
          <div className="space-y-6">
            {/* Header with Add Button */}
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">📢 {(t.serviceProviderDashboard as any)?.servicesTab || 'Services'}</h2>
                <p className="text-gray-600">{(t.serviceProviderDashboard as any)?.manageServices || 'Manage your services and listings'}</p>
              </div>
              <button
                onClick={() => setShowAddListing(true)}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                <Plus className="w-5 h-5" />
                {(t.serviceProviderDashboard as any)?.addService || 'Add Service'}
              </button>
            </div>

            {/* Listings Grid */}
            {listings.length === 0 ? (
              <div className="bg-white rounded-xl shadow-sm p-12 text-center">
                <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">{(t.serviceProviderDashboard as any)?.noListings || 'No listings'}</h3>
                <p className="text-gray-500 mb-6">{(t.serviceProviderDashboard as any)?.createFirstListing || 'Create your first listing to be visible to customers'}</p>
                <button
                  onClick={() => setShowAddListing(true)}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  <Plus className="w-5 h-5" />
                  {(t.serviceProviderDashboard as any)?.createListing || 'Create Listing'}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {listings.map((listing) => (
                  <div key={listing.id} className="bg-white rounded-xl shadow-sm overflow-hidden hover:shadow-md transition-shadow">
                    {/* Image */}
                    {listing.images && listing.images.length > 0 ? (
                      <img 
                        src={listing.images[0]} 
                        alt={listing.title}
                        className="w-full h-48 object-cover"
                      />
                    ) : (
                      <div className="w-full h-48 bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center">
                        <Wrench className="w-16 h-16 text-blue-300" />
                      </div>
                    )}
                    
                    {/* Content */}
                    <div className="p-4">
                      <div className="flex items-start justify-between mb-2">
                        <h3 className="font-bold text-gray-900">{listing.title}</h3>
                        <span className={`px-2 py-1 text-xs rounded-full ${
                          listing.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                        }`}>
                          {listing.isActive ? t.common.active : t.common.inactive}
                        </span>
                      </div>
                      
                      <p className="text-gray-600 text-sm mb-3 line-clamp-2">{listing.description}</p>
                      
                      <div className="flex items-center justify-between">
                        <div className="text-blue-600 font-bold">
                          €{listing.price}
                          <span className="text-sm font-normal text-gray-500">
                            /{listing.priceType === 'hourly' ? 'h' : listing.priceType === 'fixed' ? '' : '+'}
                          </span>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          {listing.views !== undefined && (
                            <span className="flex items-center gap-1 text-xs text-gray-500">
                              <Eye className="w-3 h-3" />
                              {listing.views}
                            </span>
                          )}
                          <button
                            onClick={() => setEditingListing(listing)}
                            className="p-2 text-blue-500 hover:bg-blue-50 rounded-lg"
                            title={(t.serviceProviderDashboard as any)?.editService || 'Edit'}
                          >
                            <Settings className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteListing(listing.id)}
                            className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                            title={(t.serviceProviderDashboard as any)?.removeService || 'Remove'}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Settings Tab */}
        {activeTab === 'settings' && (
          <div className="max-w-2xl mx-auto space-y-6">
            <h2 className="text-2xl font-bold text-gray-900">⚙️ {t.nav.settings}</h2>
            
            {/* Language Settings */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4">{t.settings.language}</h3>
              <LanguageSettingsRow onClick={() => {}} />
            </div>
            
            {/* Account Info */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4">{t.settings.appSettings || 'Informazioni Account'}</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between py-3 border-b">
                  <span className="text-gray-600">Email</span>
                  <span className="font-medium text-gray-900">{providerData.email}</span>
                </div>
                <div className="flex items-center justify-between py-3 border-b">
                  <span className="text-gray-600">{t.profileFields.competenceZone}</span>
                  <span className="font-medium text-gray-900">{providerData.zoneName || '-'}</span>
                </div>
                <div className="flex items-center justify-between py-3">
                  <span className="text-gray-600">{t.superuser.status}</span>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                    providerData.isActive ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                  }`}>
                    {providerData.isActive ? t.common.active : t.common.inactive}
                  </span>
                </div>
              </div>
            </div>
            
            {/* Delivery Products Toggle */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Store className="w-5 h-5 text-orange-600" />
                Vendita Prodotti Delivery
              </h3>
              <p className="text-sm text-gray-500 mb-4">
                Attiva questa opzione se oltre ai servizi vuoi vendere anche prodotti con consegna a domicilio. 
                La tua attività apparirà sia nella sezione "Servizi" che nella sezione "Delivery".
              </p>
              <div className="flex items-center justify-between py-3 border-t">
                <div>
                  <span className="text-gray-900 font-medium">Abilita Delivery</span>
                  <p className="text-xs text-gray-500">Mostra la tua attività anche in Delivery</p>
                </div>
                <button
                  onClick={async () => {
                    if (!providerData.id) return;
                    try {
                      const app = getFirebaseApp();
                      const db = getFirestore(app);
                      const newValue = !providerData.hasDeliveryProducts;
                      const updateData = {
                        hasDeliveryProducts: newValue,
                        updatedAt: new Date(),
                      };
                      // Update both collections for persistence
                      await updateDoc(doc(db, 'users', providerData.id), updateData);
                      await updateDoc(doc(db, 'serviceProviders', providerData.id), updateData);
                      setProviderData({ ...providerData, hasDeliveryProducts: newValue });
                    } catch (error) {
                      console.error('Error updating hasDeliveryProducts:', error);
                    }
                  }}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    providerData.hasDeliveryProducts ? 'bg-orange-500' : 'bg-gray-300'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      providerData.hasDeliveryProducts ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>
            
            {/* Coverage Zone */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Globe className="w-5 h-5 text-blue-600" />
                {t.restaurant.coverageZone || 'Zona di Copertura'}
              </h3>
              
              {/* Zona Predefinita */}
              <div className="mb-6">
                <h4 className="text-md font-medium text-gray-800 mb-2">
                  {t.restaurant.predefinedZone || 'Zona Predefinita'}
                </h4>
                <p className="text-sm text-gray-500 mb-3">
                  {t.restaurant.selectZone || 'Seleziona una zona predefinita'}
                </p>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowZoneDropdown(!showZoneDropdown)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg bg-white text-left flex items-center justify-between"
                  >
                    <span className={providerData.zoneName ? 'text-gray-900' : 'text-gray-500'}>
                      {providerData.zoneName || t.restaurant.selectZone || 'Seleziona zona'}
                    </span>
                    <ChevronDown className="w-5 h-5 text-gray-500" />
                  </button>
                  
                  {showZoneDropdown && (
                    <div className="absolute z-50 mt-1 w-full bg-white border border-gray-300 rounded-lg shadow-xl max-h-60 overflow-y-auto">
                      <button
                        type="button"
                        onClick={() => {
                          setProviderData({ ...providerData, zoneId: '', zoneName: '' });
                          setShowZoneDropdown(false);
                        }}
                        className="w-full px-4 py-3 text-left hover:bg-gray-50 text-gray-500"
                      >
                        {(t.serviceProviderDashboard as any)?.noZone || 'No zone'}
                      </button>
                      {availableZones.map((zone) => (
                        <button
                          key={zone.id}
                          type="button"
                          onClick={() => {
                            setProviderData({ ...providerData, zoneId: zone.id, zoneName: zone.name });
                            setShowZoneDropdown(false);
                          }}
                          className="w-full px-4 py-3 text-left hover:bg-blue-50 flex items-center justify-between"
                        >
                          <span className="font-medium text-gray-900">{zone.name}</span>
                          {zone.city && <span className="text-sm text-gray-500">{zone.city}</span>}
                        </button>
                      ))}
                      {availableZones.length === 0 && (
                        <div className="px-4 py-3 text-gray-500 text-center">
                          {(t.serviceProviderDashboard as any)?.noZoneAvailable || 'No zone available'}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Zona Manuale / Area di Copertura */}
              <div className="mb-4">
                <h4 className="text-md font-medium text-gray-800 mb-2">
                  {t.restaurant.manualZone || 'Area di Copertura Personalizzata'}
                </h4>
                <p className="text-sm text-gray-500 mb-3">
                  {t.restaurant.customAddress || 'Inserisci manualmente la tua area di copertura'}
                </p>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        {t.restaurant.city || 'Città'}
                      </label>
                      <input
                        type="text"
                        value={providerData.customCity || ''}
                        onChange={(e) => setProviderData({ ...providerData, customCity: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white text-gray-900"
                        placeholder="Es: Roma, Milano..."
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        {t.restaurant.province || 'Provincia'}
                      </label>
                      <input
                        type="text"
                        value={providerData.customProvince || ''}
                        onChange={(e) => setProviderData({ ...providerData, customProvince: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white text-gray-900"
                        placeholder="Es: RM, MI..."
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t.restaurant.deliveryRadius || 'Raggio di Copertura'} (km)
                </label>
                <input
                  type="number"
                  value={providerData.coverageRadius || 10}
                  onChange={(e) => setProviderData({ ...providerData, coverageRadius: parseInt(e.target.value) || 10 })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white text-gray-900"
                  min={1}
                  max={100}
                />
                <p className="text-xs text-gray-500 mt-1">{(t.serviceProviderDashboard as any)?.deliveryRadiusHint || 'Indicate the maximum radius in km within which you offer your services'}</p>
              </div>

              {/* Save Coverage Button */}
              <button
                onClick={async () => {
                  if (!providerData.id) return;
                  setSavingSettings(true);
                  try {
                    const app = getFirebaseApp();
                    const db = getFirestore(app);
                    const updateData = {
                      zoneId: providerData.zoneId || null,
                      zoneName: providerData.zoneName || null,
                      customCity: providerData.customCity || null,
                      customProvince: providerData.customProvince || null,
                      coverageRadius: providerData.coverageRadius || 10,
                      updatedAt: new Date(),
                    };
                    await updateDoc(doc(db, 'users', providerData.id), updateData);
                    // Sync with public serviceProviders collection
                    try {
                      await updateDoc(doc(db, 'serviceProviders', providerData.id), updateData);
                    } catch (e) {
                      console.log('serviceProviders doc sync skipped');
                    }
                    alert((t.serviceProviderDashboard as any)?.settingsSaved || 'Settings saved!');
                  } catch (error) {
                    console.error('Error saving settings:', error);
                    alert((t.serviceProviderDashboard as any)?.errorSavingSettings || 'Error saving settings');
                  } finally {
                    setSavingSettings(false);
                  }
                }}
                disabled={savingSettings}
                className="w-full bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 font-medium disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {savingSettings ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  `💾 ${(t.serviceProviderDashboard as any)?.saveCoverageSettings || 'Save Coverage Settings'}`
                )}
              </button>
            </div>
            
            {/* Privacy & Contact Settings */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <User className="w-5 h-5 text-blue-600" />
                {(t.serviceProviderDashboard as any)?.privacyContactSettings || 'Privacy & Contact Settings'}
              </h3>
              <p className="text-sm text-gray-500 mb-4">
                {(t.serviceProviderDashboard as any)?.privacyContactDesc || 'Choose which contact information to show to customers on your public page.'}
              </p>
              
              <div className="space-y-4">
                {/* Phone */}
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <span className="text-xl">📞</span>
                    <div>
                      <p className="font-medium text-gray-900">{(t.serviceProviderDashboard as any)?.showPhone || 'Show Phone'}</p>
                      <p className="text-xs text-gray-500">{(t.serviceProviderDashboard as any)?.showPhoneDesc || 'Customers will be able to call you'}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setProviderData(prev => prev ? { ...prev, showPhone: !prev.showPhone } : null)}
                    className={`w-12 h-6 rounded-full transition-colors ${providerData?.showPhone !== false ? 'bg-blue-600' : 'bg-gray-300'}`}
                  >
                    <div className={`w-5 h-5 bg-white rounded-full shadow transform transition-transform ${providerData?.showPhone !== false ? 'translate-x-6' : 'translate-x-0.5'}`} />
                  </button>
                </div>
                
                {/* WhatsApp */}
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <span className="text-xl">💬</span>
                    <div>
                      <p className="font-medium text-gray-900">{(t.serviceProviderDashboard as any)?.showWhatsApp || 'Show WhatsApp'}</p>
                      <p className="text-xs text-gray-500">{(t.serviceProviderDashboard as any)?.showWhatsAppDesc || 'Customers will be able to contact you on WhatsApp'}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setProviderData(prev => prev ? { ...prev, showWhatsApp: !prev.showWhatsApp } : null)}
                    className={`w-12 h-6 rounded-full transition-colors ${providerData?.showWhatsApp !== false ? 'bg-green-600' : 'bg-gray-300'}`}
                  >
                    <div className={`w-5 h-5 bg-white rounded-full shadow transform transition-transform ${providerData?.showWhatsApp !== false ? 'translate-x-6' : 'translate-x-0.5'}`} />
                  </button>
                </div>
                
                {/* Email */}
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <span className="text-xl">📧</span>
                    <div>
                      <p className="font-medium text-gray-900">{(t.serviceProviderDashboard as any)?.showEmail || 'Show Email'}</p>
                      <p className="text-xs text-gray-500">{(t.serviceProviderDashboard as any)?.showEmailDesc || 'Customers will be able to send you emails'}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setProviderData(prev => prev ? { ...prev, showEmail: !prev.showEmail } : null)}
                    className={`w-12 h-6 rounded-full transition-colors ${providerData?.showEmail !== false ? 'bg-blue-600' : 'bg-gray-300'}`}
                  >
                    <div className={`w-5 h-5 bg-white rounded-full shadow transform transition-transform ${providerData?.showEmail !== false ? 'translate-x-6' : 'translate-x-0.5'}`} />
                  </button>
                </div>
                
                {/* Instagram */}
                <div className="p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <span className="text-xl">📸</span>
                      <div>
                        <p className="font-medium text-gray-900">{(t.serviceProviderDashboard as any)?.instagramLink || 'Instagram'}</p>
                        <p className="text-xs text-gray-500">{(t.serviceProviderDashboard as any)?.instagramLinkDesc || 'Link to your Instagram profile'}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setProviderData(prev => prev ? { ...prev, showInstagram: !prev.showInstagram } : null)}
                      className={`w-12 h-6 rounded-full transition-colors ${providerData?.showInstagram ? 'bg-pink-600' : 'bg-gray-300'}`}
                    >
                      <div className={`w-5 h-5 bg-white rounded-full shadow transform transition-transform ${providerData?.showInstagram ? 'translate-x-6' : 'translate-x-0.5'}`} />
                    </button>
                  </div>
                  {providerData?.showInstagram && (
                    <input
                      type="url"
                      value={providerData?.instagramUrl || ''}
                      onChange={(e) => setProviderData(prev => prev ? { ...prev, instagramUrl: e.target.value } : null)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white text-gray-900"
                      placeholder="https://instagram.com/tuoprofilo"
                    />
                  )}
                </div>
                
                {/* Facebook */}
                <div className="p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <span className="text-xl">👤</span>
                      <div>
                        <p className="font-medium text-gray-900">{(t.serviceProviderDashboard as any)?.facebookLink || 'Facebook'}</p>
                        <p className="text-xs text-gray-500">{(t.serviceProviderDashboard as any)?.facebookLinkDesc || 'Link to your Facebook page'}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setProviderData(prev => prev ? { ...prev, showFacebook: !prev.showFacebook } : null)}
                      className={`w-12 h-6 rounded-full transition-colors ${providerData?.showFacebook ? 'bg-blue-700' : 'bg-gray-300'}`}
                    >
                      <div className={`w-5 h-5 bg-white rounded-full shadow transform transition-transform ${providerData?.showFacebook ? 'translate-x-6' : 'translate-x-0.5'}`} />
                    </button>
                  </div>
                  {providerData?.showFacebook && (
                    <input
                      type="url"
                      value={providerData?.facebookUrl || ''}
                      onChange={(e) => setProviderData(prev => prev ? { ...prev, facebookUrl: e.target.value } : null)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white text-gray-900"
                      placeholder="https://facebook.com/tuapagina"
                    />
                  )}
                </div>
              </div>
              
              {/* Save Privacy Settings Button */}
              <button
                onClick={async () => {
                  if (!providerData?.id) return;
                  setSavingSettings(true);
                  try {
                    const app = getFirebaseApp();
                    const db = getFirestore(app);
                    const updateData = {
                      showPhone: providerData.showPhone !== false,
                      showWhatsApp: providerData.showWhatsApp !== false,
                      showEmail: providerData.showEmail !== false,
                      showInstagram: providerData.showInstagram === true,
                      showFacebook: providerData.showFacebook === true,
                      instagramUrl: providerData.instagramUrl || null,
                      facebookUrl: providerData.facebookUrl || null,
                      updatedAt: new Date(),
                    };
                    await updateDoc(doc(db, 'users', providerData.id), updateData);
                    try {
                      await updateDoc(doc(db, 'serviceProviders', providerData.id), updateData);
                    } catch (e) {
                      console.log('serviceProviders doc sync skipped');
                    }
                    alert((t.serviceProviderDashboard as any)?.privacySettingsSaved || 'Privacy settings saved!');
                  } catch (error) {
                    console.error('Error saving privacy settings:', error);
                    alert((t.serviceProviderDashboard as any)?.errorSavingSettings || 'Error saving settings');
                  } finally {
                    setSavingSettings(false);
                  }
                }}
                disabled={savingSettings}
                className="w-full mt-4 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 font-medium disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {savingSettings ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  `💾 ${(t.serviceProviderDashboard as any)?.savePrivacySettings || 'Save Privacy Settings'}`
                )}
              </button>
            </div>
            
            {/* Logout */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
              >
                <LogOut className="w-5 h-5" />
                {t.common.logout}
              </button>
            </div>
          </div>
        )}

        {/* Categories Tab - Only visible if hasDeliveryProducts is enabled */}
        {activeTab === 'categories' && providerData?.hasDeliveryProducts && (
          <div className="max-w-3xl mx-auto">
            <h2 className="text-2xl font-bold mb-6">📂 {t.restaurant.categoriesManagement || 'Gestione Categorie'}</h2>
            
            {/* Active Categories */}
            <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
              <h3 className="font-semibold text-lg mb-2">{t.restaurant.yourCategories || 'Le Tue Categorie'}</h3>
              <p className="text-gray-500 mb-4 text-sm">
                {t.restaurant.categoriesActiveDesc || 'Gestisci le categorie dei tuoi prodotti delivery'}
              </p>
              
              {productCategories.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <p>{t.restaurant.noActiveCategories || 'Nessuna categoria attiva'}</p>
                  <p className="text-sm mt-1">{t.restaurant.addCategoriesBelow || 'Aggiungi categorie qui sotto'}</p>
                </div>
              ) : (
                <div className="space-y-2 mb-4">
                  {productCategories.map((cat, index) => (
                    <div key={cat.id} className="flex items-center justify-between p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <div className="flex items-center gap-3">
                        <span className="text-blue-400 font-mono text-sm">{index + 1}</span>
                        <span className="font-medium text-blue-900">{cat.name}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-blue-600">
                          {deliveryProducts.filter(item => item.categoryId === cat.id).length} {t.restaurant.products || 'prodotti'}
                        </span>
                        <button
                          onClick={async () => {
                            if (!confirm(`Eliminare la categoria "${cat.name}"? I prodotti associati non verranno eliminati.`)) return;
                            try {
                              const app = getFirebaseApp();
                              const db = getFirestore(app);
                              await deleteDoc(doc(db, 'serviceProviders', providerData.id, 'categories', cat.id));
                              setProductCategories(productCategories.filter(c => c.id !== cat.id));
                            } catch (e) {
                              console.error('Error deleting category:', e);
                            }
                          }}
                          className="p-2 text-red-500 hover:bg-red-100 rounded-lg"
                          title={t.restaurant.removeCategory || 'Rimuovi categoria'}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Add Custom Category */}
            <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
              <h3 className="font-semibold text-lg mb-2">{t.restaurant.customCategory || 'Categoria Personalizzata'}</h3>
              <p className="text-gray-500 mb-4 text-sm">
                {t.restaurant.customCategoryDesc || 'Crea una categoria personalizzata per i tuoi prodotti'}
              </p>

              {showAddCategory ? (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white text-gray-900"
                    placeholder={t.restaurant.newCategoryPlaceholder || 'Nome categoria...'}
                    autoFocus
                  />
                  <button
                    onClick={async () => {
                      if (!newCategoryName.trim()) return;
                      try {
                        const app = getFirebaseApp();
                        const db = getFirestore(app);
                        const newId = newCategoryName.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
                        const newOrder = productCategories.length + 1;
                        await setDoc(doc(db, 'serviceProviders', providerData.id, 'categories', newId), {
                          id: newId,
                          name: newCategoryName.trim(),
                          order: newOrder,
                          isCustom: true,
                        });
                        setProductCategories([...productCategories, { id: newId, name: newCategoryName.trim(), order: newOrder }]);
                        setNewCategoryName('');
                        setShowAddCategory(false);
                      } catch (e) {
                        console.error('Error adding category:', e);
                      }
                    }}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    {t.restaurant.add || 'Aggiungi'}
                  </button>
                  <button
                    onClick={() => { setShowAddCategory(false); setNewCategoryName(''); }}
                    className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                  >
                    {t.restaurant.cancel || 'Annulla'}
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setShowAddCategory(true)}
                  className="flex items-center gap-2 px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-blue-500 hover:text-blue-600 w-full justify-center"
                >
                  <Plus className="w-5 h-5" />
                  {t.restaurant.addNewCategory || 'Aggiungi Nuova Categoria'}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Prodotti Tab - Only visible if hasDeliveryProducts is enabled */}
        {activeTab === 'prodotti' && providerData?.hasDeliveryProducts && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold">🍕 {t.restaurant.menuManagement || 'Gestione Prodotti'}</h2>
              <button
                onClick={() => setShowProductForm(true)}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                <Plus className="w-5 h-5" />
                {t.restaurant.addProduct || 'Aggiungi Prodotto'}
              </button>
            </div>

            {/* Category Filter */}
            {productCategories.length > 0 && (
              <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setSelectedProductCategory('')}
                    className={`px-4 py-2 rounded-full font-medium transition-colors ${
                      selectedProductCategory === '' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {t.restaurant.allCategories || 'Tutte'}
                  </button>
                  {productCategories.map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedProductCategory(cat.id)}
                      className={`px-4 py-2 rounded-full font-medium transition-colors ${
                        selectedProductCategory === cat.id ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Products Grid */}
            {deliveryProducts.length === 0 ? (
              <div className="bg-white rounded-xl shadow-sm p-12 text-center">
                <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">{t.restaurant.noProducts || 'Nessun prodotto'}</h3>
                <p className="text-gray-500 mb-6">{t.restaurant.addFirstProduct || 'Aggiungi il tuo primo prodotto delivery'}</p>
                <button
                  onClick={() => setShowProductForm(true)}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  <Plus className="w-5 h-5" />
                  {t.restaurant.addProduct || 'Aggiungi Prodotto'}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {deliveryProducts
                  .filter(product => !selectedProductCategory || product.categoryId === selectedProductCategory)
                  .map((product) => (
                    <div key={product.id} className="bg-white rounded-xl shadow-sm overflow-hidden hover:shadow-md transition-shadow">
                      {product.image ? (
                        <img src={product.image} alt={product.name} className="w-full h-48 object-cover" />
                      ) : (
                        <div className="w-full h-48 bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center">
                          <Package className="w-16 h-16 text-blue-300" />
                        </div>
                      )}
                      
                      <div className="p-4">
                        <div className="flex items-start justify-between mb-2">
                          <h3 className="font-bold text-gray-900">{product.name}</h3>
                          <span className={`px-2 py-1 text-xs rounded-full ${
                            product.isAvailable ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                          }`}>
                            {product.isAvailable ? t.common.available || 'Disponibile' : t.common.unavailable || 'Non disponibile'}
                          </span>
                        </div>
                        
                        <p className="text-gray-600 text-sm mb-3 line-clamp-2">{product.description}</p>
                        
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="text-blue-600 font-bold text-lg">€{product.price.toFixed(2)}</span>
                            {product.originalPrice && product.originalPrice > product.price && (
                              <span className="text-gray-400 line-through text-sm ml-2">€{product.originalPrice.toFixed(2)}</span>
                            )}
                          </div>
                          
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => {
                                setEditingProduct(product);
                                setShowProductForm(true);
                              }}
                              className="p-2 text-blue-500 hover:bg-blue-50 rounded-lg"
                              title={t.restaurant.editProduct || 'Modifica'}
                            >
                              <Settings className="w-4 h-4" />
                            </button>
                            <button
                              onClick={async () => {
                                if (!confirm(`Eliminare "${product.name}"?`)) return;
                                try {
                                  const app = getFirebaseApp();
                                  const db = getFirestore(app);
                                  await deleteDoc(doc(db, 'serviceProviders', providerData.id, 'products', product.id));
                                  setDeliveryProducts(deliveryProducts.filter(p => p.id !== product.id));
                                } catch (error) {
                                  console.error('Error deleting product:', error);
                                }
                              }}
                              className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                              title={t.restaurant.deleteProduct || 'Elimina'}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}

        {/* Orders & Services Tab */}
        {activeTab === 'requests' && (() => {
          // Combine orders and service requests
          const allItems = [...productOrders, ...serviceRequests].sort((a, b) => 
            (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0)
          );
          
          const activeItems = allItems.filter(item => {
            if (item.type === 'order') {
              return ['pending', 'confirmed', 'preparing', 'ready', 'picked_up', 'delivering'].includes(item.status);
            }
            return ['pending', 'confirmed', 'scheduled', 'on_the_way', 'arrived', 'in_progress'].includes(item.status);
          });
          
          const completedItems = allItems.filter(item => {
            if (item.type === 'order') {
              return ['delivered', 'cancelled', 'expired'].includes(item.status);
            }
            return ['completed', 'cancelled'].includes(item.status);
          });
          
          return (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-gray-900">🛍️ {(t.serviceProviderDashboard as any)?.ordersAndServices || 'Ordini & Servizi'}</h2>
              
              {loadingRequests ? (
                <div className="bg-white rounded-xl shadow-sm p-12 text-center">
                  <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                  <p className="text-gray-500">{(t.serviceProviderDashboard as any)?.loadingRequests || 'Caricamento...'}</p>
                </div>
              ) : (
                <>
                  {/* Active Items Section */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                      <span className="w-3 h-3 bg-blue-500 rounded-full"></span>
                      {(t.serviceProviderDashboard as any)?.activeItems || 'Attivi'}
                    </h3>
                    
                    {activeItems.length === 0 ? (
                      <div className="bg-white rounded-xl shadow-sm p-8 text-center">
                        <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                        <p className="text-gray-500">{(t.serviceProviderDashboard as any)?.noItems || 'Nessun ordine o servizio attivo'}</p>
                      </div>
                    ) : (
                      activeItems.map((item) => (
                        <div
                          key={item.id}
                          className={`bg-white rounded-xl shadow-sm p-6 border-l-4 ${
                            item.type === 'order' ? 'border-purple-500' :
                            item.status === 'pending' ? 'border-yellow-500' : 'border-blue-500'
                          }`}
                        >
                        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              {item.type === 'order' ? <ShoppingCart className="w-5 h-5 text-purple-500" /> : <User className="w-5 h-5 text-gray-400" />}
                              <span className="px-2 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-700">
                                {item.type === 'order' ? '🛍️ ORDINE' : '🔧 SERVIZIO'}
                              </span>
                              <h3 className="font-bold text-gray-900">{item.userName || (t.serviceProviderDashboard as any)?.client || 'Client'}</h3>
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                item.status === 'pending' ? 'bg-yellow-100 text-yellow-700' : 'bg-blue-100 text-blue-700'
                              }`}>
                                {item.type === 'service' ? (
                                  item.status === 'pending' ? 'In Attesa' :
                                  item.status === 'confirmed' ? 'Confermato' :
                                  item.status === 'scheduled' ? 'Programmato' :
                                  item.status === 'on_the_way' ? 'In Arrivo' :
                                  item.status === 'arrived' ? 'Arrivato' :
                                  item.status === 'in_progress' ? 'In Corso' :
                                  item.status === 'completed' ? 'Completato' :
                                  item.status === 'cancelled' ? 'Annullato' :
                                  item.status
                                ) : (
                                  item.status === 'pending' ? 'In Attesa' : item.status === 'confirmed' ? 'Confermato' : item.status
                                )}
                              </span>
                            </div>
                            
                            <div className="space-y-1 text-sm text-gray-600">
                              {item.userPhone && (
                                <p className="flex items-center gap-2">
                                  <span className="font-medium">📞</span> {item.userPhone}
                                </p>
                              )}
                              {item.userEmail && (
                                <p className="flex items-center gap-2">
                                  <span className="font-medium">✉️</span> {item.userEmail}
                                </p>
                              )}
                              {(item.interventionAddress || item.deliveryAddress) && (
                                <p className="flex items-center gap-2">
                                  <MapPin className="w-4 h-4" /> {item.interventionAddress || item.deliveryAddress}
                                </p>
                              )}
                            </div>
                            
                            <div className="mt-3 pt-3 border-t border-gray-100">
                              {(() => {
                                // Separa prodotti e servizi per ordini misti
                                const products = item.items?.filter((i: any) => i.type === 'product' || !i.type) || [];
                                const services = item.items?.filter((i: any) => i.type === 'service') || [];
                                const isMixed = products.length > 0 && services.length > 0;
                                
                                return (
                                  <div className="space-y-4">
                                    {/* Prodotti */}
                                    {products.length > 0 && (
                                      <div>
                                        <p className="text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                                          <ShoppingCart className="w-4 h-4" />
                                          Prodotti {isMixed && `(${products.length})`}:
                                        </p>
                                        <div className="space-y-2">
                                          {products.map((subItem: any, idx: number) => (
                                            <div key={idx} className="flex justify-between items-center bg-purple-50 rounded-lg px-3 py-2">
                                              <div>
                                                <p className="font-medium text-gray-900">{subItem.title || subItem.name}</p>
                                                {subItem.quantity && (
                                                  <p className="text-xs text-gray-500">Quantità: {subItem.quantity}</p>
                                                )}
                                              </div>
                                              <p className="font-bold text-purple-600">
                                                €{(subItem.price * (subItem.quantity || 1)).toFixed(2)}
                                              </p>
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    )}
                                    
                                    {/* Servizi */}
                                    {services.length > 0 && (
                                      <div>
                                        <p className="text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                                          <User className="w-4 h-4" />
                                          Servizi {isMixed && `(${services.length})`}:
                                        </p>
                                        <div className="space-y-2">
                                          {services.map((subItem: any, idx: number) => (
                                            <div key={idx} className="flex justify-between items-center bg-blue-50 rounded-lg px-3 py-2">
                                              <div>
                                                <p className="font-medium text-gray-900">{subItem.title || subItem.name}</p>
                                                {subItem.serviceDetails?.hours && (
                                                  <p className="text-xs text-gray-500">{subItem.serviceDetails.hours} ore richieste</p>
                                                )}
                                                {subItem.serviceDetails?.preferredDate && (
                                                  <p className="text-xs text-gray-500">📅 {subItem.serviceDetails.preferredDate} {subItem.serviceDetails.preferredTime && `alle ${subItem.serviceDetails.preferredTime}`}</p>
                                                )}
                                                {subItem.serviceDetails?.notes && (
                                                  <p className="text-xs text-gray-500 italic">💬 {subItem.serviceDetails.notes}</p>
                                                )}
                                              </div>
                                              <p className="font-bold text-blue-600">
                                                €{subItem.serviceDetails?.priceType === 'hourly' ? (subItem.price * (subItem.serviceDetails.hours || 1)).toFixed(2) : (subItem.price * (subItem.quantity || 1)).toFixed(2)}
                                              </p>
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                );
                              })()}
                            </div>
                            
                            {item.notes && (
                              <div className="mt-3 p-3 bg-blue-50 rounded-lg">
                                <p className="text-sm text-blue-800">💬 {item.notes}</p>
                              </div>
                            )}
                            
                            {/* Dual Timeline for Mixed Orders */}
                            {(() => {
                              const products = item.items?.filter((i: any) => i.type === 'product' || !i.type) || [];
                              const services = item.items?.filter((i: any) => i.type === 'service') || [];
                              const isMixed = products.length > 0 && services.length > 0;
                              
                              if (!isMixed || item.type !== 'order') return null;
                              
                              return (
                                <div className="mt-4 pt-4 border-t border-gray-200">
                                  <p className="text-sm font-semibold text-gray-700 mb-3">📊 Stato Avanzamento</p>
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {/* Timeline Consegna Prodotti */}
                                    <div className="bg-purple-50 rounded-lg p-3">
                                      <p className="text-xs font-semibold text-purple-700 mb-2 flex items-center gap-1">
                                        <ShoppingCart className="w-3 h-3" />
                                        Consegna Prodotti
                                      </p>
                                      <div className="space-y-1 text-xs">
                                        <div className={`flex items-center gap-2 ${['pending', 'confirmed', 'preparing', 'ready', 'picked_up', 'delivering', 'delivered'].includes(item.status) ? 'text-purple-600 font-medium' : 'text-gray-400'}`}>
                                          <div className={`w-2 h-2 rounded-full ${item.status === 'pending' ? 'bg-purple-600' : 'bg-gray-300'}`} />
                                          In Attesa
                                        </div>
                                        <div className={`flex items-center gap-2 ${['confirmed', 'preparing', 'ready', 'picked_up', 'delivering', 'delivered'].includes(item.status) ? 'text-purple-600 font-medium' : 'text-gray-400'}`}>
                                          <div className={`w-2 h-2 rounded-full ${item.status === 'confirmed' ? 'bg-purple-600' : 'bg-gray-300'}`} />
                                          Confermato
                                        </div>
                                        <div className={`flex items-center gap-2 ${['preparing', 'ready', 'picked_up', 'delivering', 'delivered'].includes(item.status) ? 'text-purple-600 font-medium' : 'text-gray-400'}`}>
                                          <div className={`w-2 h-2 rounded-full ${item.status === 'preparing' ? 'bg-purple-600' : 'bg-gray-300'}`} />
                                          In Preparazione
                                        </div>
                                        <div className={`flex items-center gap-2 ${['ready', 'picked_up', 'delivering', 'delivered'].includes(item.status) ? 'text-purple-600 font-medium' : 'text-gray-400'}`}>
                                          <div className={`w-2 h-2 rounded-full ${item.status === 'ready' ? 'bg-purple-600' : 'bg-gray-300'}`} />
                                          Pronto per Ritiro
                                        </div>
                                        <div className={`flex items-center gap-2 ${['picked_up', 'delivering', 'delivered'].includes(item.status) ? 'text-purple-600 font-medium' : 'text-gray-400'}`}>
                                          <div className={`w-2 h-2 rounded-full ${item.status === 'picked_up' ? 'bg-purple-600' : 'bg-gray-300'}`} />
                                          Ritirato
                                        </div>
                                        <div className={`flex items-center gap-2 ${['delivering', 'delivered'].includes(item.status) ? 'text-purple-600 font-medium' : 'text-gray-400'}`}>
                                          <div className={`w-2 h-2 rounded-full ${item.status === 'delivering' ? 'bg-purple-600' : 'bg-gray-300'}`} />
                                          In Consegna
                                        </div>
                                        <div className={`flex items-center gap-2 ${item.status === 'delivered' ? 'text-green-600 font-bold' : 'text-gray-400'}`}>
                                          <div className={`w-2 h-2 rounded-full ${item.status === 'delivered' ? 'bg-green-600' : 'bg-gray-300'}`} />
                                          Consegnato
                                        </div>
                                      </div>
                                    </div>
                                    
                                    {/* Timeline Servizio */}
                                    <div className="bg-blue-50 rounded-lg p-3">
                                      <p className="text-xs font-semibold text-blue-700 mb-2 flex items-center gap-1">
                                        <User className="w-3 h-3" />
                                        Intervento Servizio
                                      </p>
                                      <div className="space-y-1 text-xs">
                                        <div className={`flex items-center gap-2 ${['pending', 'scheduled', 'in_progress', 'completed'].includes(item.serviceStatus || 'pending') ? 'text-blue-600 font-medium' : 'text-gray-400'}`}>
                                          <div className={`w-2 h-2 rounded-full ${(item.serviceStatus || 'pending') === 'pending' ? 'bg-blue-600' : 'bg-gray-300'}`} />
                                          In Attesa Programmazione
                                        </div>
                                        <div className={`flex items-center gap-2 ${['scheduled', 'in_progress', 'completed'].includes(item.serviceStatus || '') ? 'text-blue-600 font-medium' : 'text-gray-400'}`}>
                                          <div className={`w-2 h-2 rounded-full ${item.serviceStatus === 'scheduled' ? 'bg-blue-600' : 'bg-gray-300'}`} />
                                          Programmato
                                          {item.serviceScheduledDate && (
                                            <span className="text-[10px]">({item.serviceScheduledDate})</span>
                                          )}
                                        </div>
                                        <div className={`flex items-center gap-2 ${['in_progress', 'completed'].includes(item.serviceStatus || '') ? 'text-blue-600 font-medium' : 'text-gray-400'}`}>
                                          <div className={`w-2 h-2 rounded-full ${item.serviceStatus === 'in_progress' ? 'bg-blue-600' : 'bg-gray-300'}`} />
                                          In Corso
                                        </div>
                                        <div className={`flex items-center gap-2 ${item.serviceStatus === 'completed' ? 'text-green-600 font-bold' : 'text-gray-400'}`}>
                                          <div className={`w-2 h-2 rounded-full ${item.serviceStatus === 'completed' ? 'bg-green-600' : 'bg-gray-300'}`} />
                                          Completato
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              );
                            })()}
                          </div>
                          
                          <div className="flex flex-col items-end gap-2">
                            <p className="text-2xl font-bold text-green-600">€{(item.total || item.subtotal || 0).toFixed(2)}</p>
                            <p className="text-xs text-gray-500">
                              {item.createdAt?.toLocaleDateString?.('it-IT', { day: '2-digit', month: 'short', year: 'numeric' })}
                            </p>
                            
                            {/* Action Buttons for Orders */}
                            {item.type === 'order' && (
                              <div className="flex flex-col gap-2 mt-2">
                                {/* Product Order Status Buttons */}
                                {item.status === 'pending' && (
                                  <div className="flex gap-2">
                                    <button
                                      onClick={async () => {
                                        try {
                                          const app = getFirebaseApp();
                                          const db = getFirestore(app);
                                          await updateDoc(doc(db, 'orders', item.id), {
                                            status: 'confirmed',
                                            updatedAt: new Date()
                                          });
                                        } catch (error) {
                                          console.error('Error confirming order:', error);
                                        }
                                      }}
                                      className="flex-1 px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-xs font-medium"
                                    >
                                      ✓ Conferma Ordine
                                    </button>
                                    <button
                                      onClick={async () => {
                                        try {
                                          const app = getFirebaseApp();
                                          const db = getFirestore(app);
                                          await updateDoc(doc(db, 'orders', item.id), {
                                            status: 'cancelled',
                                            updatedAt: new Date()
                                          });
                                        } catch (error) {
                                          console.error('Error cancelling order:', error);
                                        }
                                      }}
                                      className="flex-1 px-3 py-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 text-xs font-medium"
                                    >
                                      ✗ Annulla
                                    </button>
                                  </div>
                                )}
                                
                                {item.status === 'confirmed' && (
                                  <button
                                    onClick={async () => {
                                      try {
                                        const app = getFirebaseApp();
                                        const db = getFirestore(app);
                                        await updateDoc(doc(db, 'orders', item.id), {
                                          status: 'preparing',
                                          updatedAt: new Date()
                                        });
                                      } catch (error) {
                                        console.error('Error updating order:', error);
                                      }
                                    }}
                                    className="px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-xs font-medium"
                                  >
                                    📦 Inizia Preparazione
                                  </button>
                                )}
                                
                                {item.status === 'preparing' && (
                                  <button
                                    onClick={async () => {
                                      try {
                                        const app = getFirebaseApp();
                                        const db = getFirestore(app);
                                        await updateDoc(doc(db, 'orders', item.id), {
                                          status: 'ready',
                                          updatedAt: new Date()
                                        });
                                      } catch (error) {
                                        console.error('Error updating order:', error);
                                      }
                                    }}
                                    className="px-3 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 text-xs font-medium"
                                  >
                                    ✓ Pronto per Ritiro
                                  </button>
                                )}
                                
                                {item.status === 'ready' && (
                                  <div className="flex flex-col gap-2">
                                    <p className="text-xs text-gray-600">In attesa del rider...</p>
                                    <button
                                      onClick={async () => {
                                        if (!confirm('Consegnare l\'ordine autonomamente senza rider?')) return;
                                        try {
                                          const app = getFirebaseApp();
                                          const db = getFirestore(app);
                                          await updateDoc(doc(db, 'orders', item.id), {
                                            status: 'picked_up',
                                            selfDelivery: true,
                                            updatedAt: new Date()
                                          });
                                        } catch (error) {
                                          console.error('Error updating order:', error);
                                        }
                                      }}
                                      className="px-3 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 text-xs font-medium"
                                    >
                                      🚗 Consegno Io
                                    </button>
                                  </div>
                                )}
                                
                                {item.status === 'picked_up' && item.selfDelivery && (
                                  <button
                                    onClick={async () => {
                                      try {
                                        const app = getFirebaseApp();
                                        const db = getFirestore(app);
                                        await updateDoc(doc(db, 'orders', item.id), {
                                          status: 'delivering',
                                          selfDelivery: true,
                                          updatedAt: new Date()
                                        });
                                      } catch (error) {
                                        console.error('Error updating order:', error);
                                      }
                                    }}
                                    className="px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-xs font-medium"
                                  >
                                    🚚 In Consegna
                                  </button>
                                )}
                                
                                {item.status === 'delivering' && item.selfDelivery && (
                                  <button
                                    onClick={async () => {
                                      if (!confirm('Confermare la consegna completata?')) return;
                                      try {
                                        const app = getFirebaseApp();
                                        const db = getFirestore(app);
                                        await updateDoc(doc(db, 'orders', item.id), {
                                          status: 'delivered',
                                          deliveredAt: new Date(),
                                          updatedAt: new Date()
                                        });
                                      } catch (error) {
                                        console.error('Error updating order:', error);
                                      }
                                    }}
                                    className="px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-xs font-medium"
                                  >
                                    ✓ Consegnato
                                  </button>
                                )}
                                
                                {/* Service Status Buttons for Mixed Orders */}
                                {(() => {
                                  const services = item.items?.filter((i: any) => i.type === 'service') || [];
                                  if (services.length === 0) return null;
                                  
                                  return (
                                    <div className="mt-2 pt-2 border-t border-gray-200">
                                      <p className="text-xs text-gray-600 mb-2">Gestione Servizio:</p>
                                      {(!item.serviceStatus || item.serviceStatus === 'pending') && (
                                        <button
                                          onClick={async () => {
                                            const date = prompt('Data programmazione (YYYY-MM-DD):', new Date().toISOString().split('T')[0]);
                                            if (!date) return;
                                            const time = prompt('Ora programmazione (HH:MM):', '09:00');
                                            if (!time) return;
                                            
                                            try {
                                              const app = getFirebaseApp();
                                              const db = getFirestore(app);
                                              await updateDoc(doc(db, 'orders', item.id), {
                                                serviceStatus: 'scheduled',
                                                serviceScheduledDate: date,
                                                serviceScheduledTime: time,
                                                updatedAt: new Date()
                                              });
                                            } catch (error) {
                                              console.error('Error scheduling service:', error);
                                            }
                                          }}
                                          className="w-full px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-xs font-medium"
                                        >
                                          📅 Programma Servizio
                                        </button>
                                      )}
                                      
                                      {item.serviceStatus === 'scheduled' && (
                                        <button
                                          onClick={async () => {
                                            try {
                                              const app = getFirebaseApp();
                                              const db = getFirestore(app);
                                              await updateDoc(doc(db, 'orders', item.id), {
                                                serviceStatus: 'in_progress',
                                                updatedAt: new Date()
                                              });
                                            } catch (error) {
                                              console.error('Error starting service:', error);
                                            }
                                          }}
                                          className="w-full px-3 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 text-xs font-medium"
                                        >
                                          🔧 Inizia Intervento
                                        </button>
                                      )}
                                      
                                      {item.serviceStatus === 'in_progress' && (
                                        <button
                                          onClick={async () => {
                                            try {
                                              const app = getFirebaseApp();
                                              const db = getFirestore(app);
                                              await updateDoc(doc(db, 'orders', item.id), {
                                                serviceStatus: 'completed',
                                                serviceCompletedAt: new Date(),
                                                updatedAt: new Date()
                                              });
                                            } catch (error) {
                                              console.error('Error completing service:', error);
                                            }
                                          }}
                                          className="w-full px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-xs font-medium"
                                        >
                                          ✓ Completa Servizio
                                        </button>
                                      )}
                                    </div>
                                  );
                                })()}
                              </div>
                            )}
                            
                            {/* Action Buttons for Service Requests */}
                            {item.type === 'service' && (
                              <div className="flex flex-col gap-2 mt-2">
                                {item.status === 'pending' && (
                                  <div className="flex gap-2">
                                    <button
                                      onClick={async (e) => {
                                        e.stopPropagation();
                                        try {
                                          const app = getFirebaseApp();
                                          const db = getFirestore(app);
                                          await updateDoc(doc(db, 'serviceRequests', item.id), {
                                            status: 'confirmed',
                                            'timeline.accepted': new Date(),
                                            updatedAt: new Date()
                                          });
                                        } catch (error) {
                                          console.error('Error confirming request:', error);
                                        }
                                      }}
                                      className="flex-1 px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-xs font-medium"
                                    >
                                      ✓ Accetta Richiesta
                                    </button>
                                    <button
                                      onClick={async (e) => {
                                        e.stopPropagation();
                                        try {
                                          const app = getFirebaseApp();
                                          const db = getFirestore(app);
                                          await updateDoc(doc(db, 'serviceRequests', item.id), {
                                            status: 'cancelled',
                                            updatedAt: new Date()
                                          });
                                        } catch (error) {
                                          console.error('Error cancelling request:', error);
                                        }
                                      }}
                                      className="flex-1 px-3 py-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 text-xs font-medium"
                                    >
                                      ✗ Rifiuta
                                    </button>
                                  </div>
                                )}
                                
                                {item.status === 'confirmed' && (
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSchedulingRequest(item);
                                      setScheduleDate(item.scheduledDate || new Date().toISOString().split('T')[0]);
                                      setScheduleTime(item.scheduledTime || '09:00');
                                      setShowScheduleDialog(true);
                                    }}
                                    className="px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-xs font-medium"
                                  >
                                    📅 Programma Intervento
                                  </button>
                                )}
                                
                                {item.status === 'scheduled' && (
                                  <button
                                    onClick={async (e) => {
                                      e.stopPropagation();
                                      setEtaRequest(item);
                                      setEtaMinutes('30');
                                      setShowEtaDialog(true);
                                    }}
                                    className="px-3 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 text-xs font-medium"
                                  >
                                    🚗 In Arrivo
                                  </button>
                                )}
                                
                                {item.status === 'on_the_way' && (
                                  <button
                                    onClick={async (e) => {
                                      e.stopPropagation();
                                      try {
                                        const app = getFirebaseApp();
                                        const db = getFirestore(app);
                                        await updateDoc(doc(db, 'serviceRequests', item.id), {
                                          status: 'arrived',
                                          'timeline.arrived': new Date(),
                                          updatedAt: new Date()
                                        });
                                      } catch (error) {
                                        console.error('Error updating request:', error);
                                      }
                                    }}
                                    className="px-3 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 text-xs font-medium"
                                  >
                                    📍 Arrivato sul Posto
                                  </button>
                                )}
                                
                                {item.status === 'arrived' && (
                                  <button
                                    onClick={async (e) => {
                                      e.stopPropagation();
                                      try {
                                        const app = getFirebaseApp();
                                        const db = getFirestore(app);
                                        await updateDoc(doc(db, 'serviceRequests', item.id), {
                                          status: 'in_progress',
                                          'timeline.inProgress': new Date(),
                                          updatedAt: new Date()
                                        });
                                      } catch (error) {
                                        console.error('Error updating request:', error);
                                      }
                                    }}
                                    className="px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-xs font-medium"
                                  >
                                    🔧 Inizia Servizio
                                  </button>
                                )}
                                
                                {item.status === 'in_progress' && (
                                  <button
                                    onClick={async (e) => {
                                      e.stopPropagation();
                                      if (!confirm('Confermare il completamento del servizio?')) return;
                                      try {
                                        const app = getFirebaseApp();
                                        const db = getFirestore(app);
                                        await updateDoc(doc(db, 'serviceRequests', item.id), {
                                          status: 'completed',
                                          'timeline.completed': new Date(),
                                          updatedAt: new Date()
                                        });
                                      } catch (error) {
                                        console.error('Error completing request:', error);
                                      }
                                    }}
                                    className="px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-xs font-medium"
                                  >
                                    ✓ Servizio Completato
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                      ))
                    )}
                  </div>

                  {/* History Section - Completed and Cancelled */}
                  <div className="space-y-4 mt-8 pt-8 border-t border-gray-200">
                    <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                      <span className="w-3 h-3 bg-gray-400 rounded-full"></span>
                      📜 {(t.serviceProviderDashboard as any)?.history || 'Storico'}
                    </h3>
                    
                    {completedItems.length === 0 ? (
                    <div className="bg-gray-50 rounded-xl p-6 text-center">
                      <p className="text-gray-400 text-sm">{(t.serviceProviderDashboard as any)?.noRequests || 'No requests'}</p>
                    </div>
                    ) : (
                      completedItems.map((item) => (
                        <div
                          key={item.id}
                          className={`bg-gray-50 rounded-xl p-4 border-l-4 ${
                            item.status === 'completed' || item.status === 'delivered' ? 'border-green-500' : 'border-red-500'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              {item.type === 'order' ? <ShoppingCart className="w-4 h-4 text-purple-400" /> : <User className="w-4 h-4 text-gray-400" />}
                              <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-purple-50 text-purple-600">
                                {item.type === 'order' ? '🛍️' : '🔧'}
                              </span>
                              <span className="font-medium text-gray-700">{item.userName || 'Cliente'}</span>
                              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                                item.status === 'completed' || item.status === 'delivered' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                              }`}>
                                {item.status === 'completed' || item.status === 'delivered' ? 'Completato' : 'Annullato'}
                              </span>
                            </div>
                            <div className="flex items-center gap-4">
                              <span className="font-bold text-gray-600">€{(item.total || item.subtotal || 0).toFixed(2)}</span>
                              <span className="text-xs text-gray-400">
                                {item.createdAt?.toLocaleDateString?.('it-IT', { day: '2-digit', month: 'short', year: 'numeric' })}
                              </span>
                              {item.status === 'cancelled' && item.type === 'service' && (
                                <button
                                  onClick={async (e) => {
                                    e.stopPropagation();
                                    if (!confirm('Eliminare questa richiesta?')) return;
                                    try {
                                      const app = getFirebaseApp();
                                      const db = getFirestore(app);
                                      await deleteDoc(doc(db, 'serviceRequests', item.id));
                                    } catch (error) {
                                      console.error('Error deleting request:', error);
                                    }
                                  }}
                                  className="p-1.5 text-red-500 hover:bg-red-100 rounded-lg transition-colors"
                                  title="Elimina"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </div>
                          <div className="mt-2 text-sm text-gray-500">
                            {item.items?.map((subItem: any) => subItem.title || subItem.name).join(', ')}
                          </div>
                        </div>
                      ))
                    )}
                </div>
              </>
            )}
          </div>
          );
        })()}

        {/* Earnings Tab */}
        {activeTab === 'earnings' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-gray-900">💰 {t.nav.earnings || 'Guadagni'}</h2>
            
            {/* Earnings Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-white rounded-xl shadow-sm p-6">
                <p className="text-sm text-gray-600 mb-1">{t.restaurant?.today || 'Oggi'}</p>
                <p className="text-2xl font-bold text-green-600">€0.00</p>
              </div>
              <div className="bg-white rounded-xl shadow-sm p-6">
                <p className="text-sm text-gray-600 mb-1">{t.restaurant?.thisWeek || 'Questa settimana'}</p>
                <p className="text-2xl font-bold text-blue-600">€0.00</p>
              </div>
              <div className="bg-white rounded-xl shadow-sm p-6">
                <p className="text-sm text-gray-600 mb-1">{t.restaurant?.thisMonth || 'Questo mese'}</p>
                <p className="text-2xl font-bold text-purple-600">€0.00</p>
              </div>
              <div className="bg-white rounded-xl shadow-sm p-6">
                <p className="text-sm text-gray-600 mb-1">{t.restaurant?.total2 || 'Totale'}</p>
                <p className="text-2xl font-bold text-orange-600">€{(providerData.totalEarnings || 0).toFixed(2)}</p>
              </div>
            </div>

            {/* Withdraw Panel */}
            {(() => {
              const today = new Date();
              const isMonday = today.getDay() === 1;
              const daysSinceMonday = (today.getDay() + 6) % 7;
              const balance = providerData.totalEarnings || 0;
              const isWithdrawRecommended = isMonday || balance === 0;
              
              return (
                <div className={`rounded-xl shadow-lg p-6 ${
                  isWithdrawRecommended 
                    ? 'bg-gradient-to-r from-green-500 to-green-600' 
                    : 'bg-gradient-to-r from-orange-500 to-orange-600'
                }`}>
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Wallet className="w-5 h-5 text-white/80" />
                        <h3 className="text-lg font-bold text-white">{t.restaurant?.availableForWithdraw || 'Disponibile per Prelievo'}</h3>
                        {isMonday && (
                          <span className="px-2 py-1 bg-white/20 rounded-full text-xs text-white">
                            ✨ {t.restaurant?.recommendedDay || 'Giorno consigliato'}
                          </span>
                        )}
                      </div>
                      <div className="flex items-baseline gap-3 mb-3">
                        <span className="text-3xl font-bold text-white">€{balance.toFixed(2)}</span>
                        <span className="text-white/70">{t.restaurant?.freeWithdraw || 'Prelievo gratuito'}</span>
                      </div>
                      <p className="text-sm text-white/80">
                        {isMonday 
                          ? `🎉 ${t.restaurant?.mondayIdeal || 'Lunedì è il giorno ideale per i prelievi!'}`
                          : `💡 ${t.restaurant?.withdrawRecommendation || 'Consigliamo di prelevare ogni lunedì per una gestione ottimale.'}`
                        }
                      </p>
                    </div>
                    <div className="flex flex-col items-center gap-2">
                      <button
                        onClick={() => {
                          if (balance > 0) {
                            if (!providerData.stripeAccountId) {
                              alert('⚠️ Configura prima il tuo account Stripe nelle impostazioni per poter ricevere pagamenti.');
                            } else {
                              alert(`💰 Prelievo di €${balance.toFixed(2)} richiesto!\n\nIl trasferimento verrà elaborato entro 2-3 giorni lavorativi.`);
                            }
                          }
                        }}
                        disabled={balance <= 0}
                        className={`px-8 py-4 rounded-xl font-bold text-lg transition-all ${
                          balance > 0
                            ? isWithdrawRecommended
                              ? 'bg-white text-green-600 hover:bg-green-50 shadow-lg hover:shadow-xl'
                              : 'bg-white text-orange-600 hover:bg-orange-50 shadow-lg hover:shadow-xl'
                            : 'bg-white/30 text-white/50 cursor-not-allowed'
                        }`}
                      >
                        💰 {t.restaurant?.withdrawNow || 'Preleva Ora'}
                      </button>
                      {!isMonday && balance > 0 && (
                        <p className="text-xs text-white/70">
                          {t.restaurant?.nextMonday || 'Prossimo lunedì tra'} {7 - daysSinceMonday} {t.restaurant?.days || 'giorni'}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Payment Information - Only IBAN for receiving payments */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <div className="flex items-center gap-3 mb-4">
                <CreditCard className="w-6 h-6 text-blue-600" />
                <h3 className="text-lg font-bold text-gray-900">💳 Coordinate Bancarie</h3>
              </div>
              
              <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                <p className="text-sm text-blue-700 mb-3">
                  Per ricevere i pagamenti dai clienti, inserisci il tuo IBAN. I pagamenti verranno trasferiti automaticamente sul tuo conto.
                </p>
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">IBAN</label>
                    <input
                      type="text"
                      placeholder="IT00 X000 0000 0000 0000 0000 000"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white text-gray-900"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nome Intestatario</label>
                    <input
                      type="text"
                      placeholder="Mario Rossi"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white text-gray-900"
                      defaultValue={`${providerData.firstName} ${providerData.lastName}`}
                    />
                  </div>
                  <button className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium">
                    Salva Coordinate Bancarie
                  </button>
                </div>
              </div>
              
              <div className="mt-4 text-xs text-gray-500">
                <p>ℹ️ I pagamenti vengono elaborati tramite Stripe in modo sicuro. La piattaforma trattiene la commissione e trasferisce il resto direttamente sul tuo conto.</p>
              </div>
            </div>

            {/* Transaction History */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h3 className="text-lg font-bold mb-4">📊 {(t.serviceProviderDashboard as any)?.transactionHistory || 'Transaction History'}</h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 text-gray-600 font-medium">{(t.serviceProviderDashboard as any)?.date || 'Date'}</th>
                      <th className="text-left py-3 px-4 text-gray-600 font-medium">{(t.serviceProviderDashboard as any)?.service || 'Service'}</th>
                      <th className="text-left py-3 px-4 text-gray-600 font-medium">{(t.serviceProviderDashboard as any)?.client || 'Client'}</th>
                      <th className="text-right py-3 px-4 text-gray-600 font-medium">{(t.serviceProviderDashboard as any)?.amount || 'Amount'}</th>
                      <th className="text-center py-3 px-4 text-gray-600 font-medium">{t.superuser.status}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={5} className="text-center py-8 text-gray-500">
                        {(t.serviceProviderDashboard as any)?.noTransactions || 'No completed transactions'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Add Listing Dialog */}
      {showAddListing && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b sticky top-0 bg-white">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold text-gray-900">📢 {(t.serviceProviderDashboard as any)?.newListing || 'New Listing'}</h3>
                <button
                  onClick={() => setShowAddListing(false)}
                  className="p-2 text-gray-400 hover:text-gray-600 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            
            <div className="p-6 space-y-4">
              {/* Title */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {(t.serviceProviderDashboard as any)?.listingTitle || 'Listing Title'} *
                </label>
                <input
                  type="text"
                  value={newListing.title}
                  onChange={(e) => setNewListing({ ...newListing, title: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 bg-white text-gray-900"
                  placeholder={(t.serviceProviderDashboard as any)?.listingTitlePlaceholder || 'E.g.: Plumbing repairs'}
                />
              </div>
              
              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t.common.description}
                </label>
                <textarea
                  value={newListing.description}
                  onChange={(e) => setNewListing({ ...newListing, description: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 bg-white text-gray-900"
                  placeholder={(t.serviceProviderDashboard as any)?.describeService || 'Describe the service you offer...'}
                />
              </div>
              
              {/* Price */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t.common.price} (€) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={newListing.price}
                    onChange={(e) => setNewListing({ ...newListing, price: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 bg-white text-gray-900"
                    placeholder="25.00"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {(t.serviceProviderDashboard as any)?.priceType || 'Price Type'}
                  </label>
                  <select
                    value={newListing.priceType}
                    onChange={(e) => setNewListing({ ...newListing, priceType: e.target.value as any })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 bg-white text-gray-900"
                  >
                    <option value="hourly">{(t.serviceProviderDashboard as any)?.priceHourly || 'Per hour'}</option>
                    <option value="fixed">{(t.serviceProviderDashboard as any)?.priceFixed || 'Fixed'}</option>
                    <option value="starting_from">{(t.serviceProviderDashboard as any)?.priceStartingFrom || 'Starting from'}</option>
                  </select>
                </div>
              </div>
              
              {/* Images */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  📷 {(t.serviceProviderDashboard as any)?.photos || 'Photos'} ({newListing.images.length}/3)
                </label>
                <p className="text-xs text-gray-500 mb-2">
                  {(t.serviceProviderDashboard as any)?.maxPhotos || 'Maximum 3 photos'} - {(t.serviceProviderDashboard as any)?.recommendedSize || 'Recommended size'}: 400 x 300px (4:3)
                </p>
                <div className="flex flex-wrap gap-2">
                  {newListing.images.map((img, idx) => (
                    <div key={idx} className="relative w-20 h-20">
                      <img src={img} alt="" className="w-full h-full object-cover rounded-lg" />
                      <button
                        onClick={() => setNewListing({
                          ...newListing,
                          images: newListing.images.filter((_, i) => i !== idx)
                        })}
                        className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-xs"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  {newListing.images.length < 3 && (
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploadingImage}
                      className="w-20 h-20 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center text-gray-400 hover:border-blue-400 hover:text-blue-400"
                    >
                      {uploadingImage ? (
                        <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <Plus className="w-6 h-6" />
                      )}
                    </button>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleListingImageUpload}
                    className="hidden"
                  />
                </div>
              </div>

              {/* Videos */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  🎬 {(t.serviceProviderDashboard as any)?.videos || 'Videos'} ({newListing.videos.length}/3)
                </label>
                <p className="text-xs text-gray-500 mb-2">
                  {(t.serviceProviderDashboard as any)?.maxVideos || 'Maximum 3 videos'} - {(t.serviceProviderDashboard as any)?.maxVideoDuration || 'Max 2 minutes each'} - {(t.serviceProviderDashboard as any)?.maxVideoSize || 'Max 100MB'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {newListing.videos.map((vid, idx) => (
                    <div key={idx} className="relative w-24 h-20">
                      <video src={vid} className="w-full h-full object-cover rounded-lg" />
                      <div className="absolute inset-0 bg-black/30 rounded-lg flex items-center justify-center">
                        <span className="text-white text-xs">🎬</span>
                      </div>
                      <button
                        onClick={() => setNewListing({
                          ...newListing,
                          videos: newListing.videos.filter((_, i) => i !== idx)
                        })}
                        className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-xs"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  {newListing.videos.length < 3 && (
                    <button
                      onClick={() => videoInputRef.current?.click()}
                      disabled={uploadingVideo}
                      className="w-24 h-20 border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center text-gray-400 hover:border-blue-400 hover:text-blue-400"
                    >
                      {uploadingVideo ? (
                        <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <>
                          <Plus className="w-5 h-5" />
                          <span className="text-xs mt-1">Video</span>
                        </>
                      )}
                    </button>
                  )}
                  <input
                    ref={videoInputRef}
                    type="file"
                    accept="video/*"
                    onChange={handleListingVideoUpload}
                    className="hidden"
                  />
                </div>
              </div>
            </div>
            
            <div className="p-6 border-t bg-gray-50 flex gap-3">
              <button
                onClick={() => setShowAddListing(false)}
                className="flex-1 px-4 py-3 border border-gray-300 rounded-xl hover:bg-gray-100"
              >
                {t.common.cancel}
              </button>
              <button
                onClick={handleAddListing}
                disabled={savingListing || !newListing.title || !newListing.price}
                className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {savingListing ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <Plus className="w-5 h-5" />
                    {(t.serviceProviderDashboard as any)?.publishListing || 'Publish Listing'}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Listing Dialog */}
      {editingListing && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b sticky top-0 bg-white">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold text-gray-900">✏️ {(t.serviceProviderDashboard as any)?.editService || 'Edit Service'}</h3>
                <button
                  onClick={() => setEditingListing(null)}
                  className="p-2 text-gray-400 hover:text-gray-600 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            
            <div className="p-6 space-y-4">
              {/* Title */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {(t.serviceProviderDashboard as any)?.listingTitle || 'Listing Title'} *
                </label>
                <input
                  type="text"
                  value={editingListing.title}
                  onChange={(e) => setEditingListing({ ...editingListing, title: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 bg-white text-gray-900"
                />
              </div>
              
              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t.common.description}
                </label>
                <textarea
                  value={editingListing.description}
                  onChange={(e) => setEditingListing({ ...editingListing, description: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 bg-white text-gray-900"
                />
              </div>
              
              {/* Price */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t.common.price} (€) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={editingListing.price}
                    onChange={(e) => setEditingListing({ ...editingListing, price: parseFloat(e.target.value) || 0 })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 bg-white text-gray-900"
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {(t.serviceProviderDashboard as any)?.priceType || 'Price Type'}
                  </label>
                  <select
                    value={editingListing.priceType}
                    onChange={(e) => setEditingListing({ ...editingListing, priceType: e.target.value as any })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 bg-white text-gray-900"
                  >
                    <option value="hourly">{(t.serviceProviderDashboard as any)?.priceHourly || 'Per hour'}</option>
                    <option value="fixed">{(t.serviceProviderDashboard as any)?.priceFixed || 'Fixed'}</option>
                    <option value="starting_from">{(t.serviceProviderDashboard as any)?.priceStartingFrom || 'Starting from'}</option>
                  </select>
                </div>
              </div>
              
              {/* Images */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  📷 {(t.serviceProviderDashboard as any)?.photos || 'Photos'} ({editingListing.images?.length || 0}/3)
                </label>
                <p className="text-xs text-gray-500 mb-2">
                  {(t.serviceProviderDashboard as any)?.maxPhotos || 'Maximum 3 photos'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {(editingListing.images || []).map((img, idx) => (
                    <div key={idx} className="relative w-20 h-20">
                      <img src={img} alt="" className="w-full h-full object-cover rounded-lg" />
                      <button
                        onClick={() => setEditingListing({
                          ...editingListing,
                          images: editingListing.images.filter((_, i) => i !== idx)
                        })}
                        className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-xs"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  {(editingListing.images?.length || 0) < 3 && (
                    <button
                      onClick={() => {
                        const input = document.createElement('input');
                        input.type = 'file';
                        input.accept = 'image/*';
                        input.onchange = async (e) => {
                          const file = (e.target as HTMLInputElement).files?.[0];
                          if (!file) return;
                          setUploadingImage(true);
                          try {
                            const app = getFirebaseApp();
                            const storage = getStorage(app);
                            const auth = getAuth(app);
                            if (!auth.currentUser) return;
                            const storageRef = ref(storage, `serviceListings/${auth.currentUser.uid}/${Date.now()}_${file.name}`);
                            await uploadBytes(storageRef, file);
                            const downloadURL = await getDownloadURL(storageRef);
                            setEditingListing(prev => prev ? {
                              ...prev,
                              images: [...(prev.images || []), downloadURL],
                            } : null);
                          } catch (error) {
                            console.error('Error uploading image:', error);
                          } finally {
                            setUploadingImage(false);
                          }
                        };
                        input.click();
                      }}
                      disabled={uploadingImage}
                      className="w-20 h-20 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center text-gray-400 hover:border-blue-400 hover:text-blue-400"
                    >
                      {uploadingImage ? (
                        <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <Plus className="w-6 h-6" />
                      )}
                    </button>
                  )}
                </div>
              </div>

              {/* Videos */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  🎬 {(t.serviceProviderDashboard as any)?.videos || 'Videos'} ({editingListing.videos?.length || 0}/3)
                </label>
                <p className="text-xs text-gray-500 mb-2">
                  {(t.serviceProviderDashboard as any)?.maxVideos || 'Maximum 3 videos'} - {(t.serviceProviderDashboard as any)?.maxVideoDuration || 'Max 2 minutes each'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {(editingListing.videos || []).map((vid, idx) => (
                    <div key={idx} className="relative w-24 h-20">
                      <video src={vid} className="w-full h-full object-cover rounded-lg" />
                      <div className="absolute inset-0 bg-black/30 rounded-lg flex items-center justify-center">
                        <span className="text-white text-xs">🎬</span>
                      </div>
                      <button
                        onClick={() => setEditingListing({
                          ...editingListing,
                          videos: editingListing.videos.filter((_, i) => i !== idx)
                        })}
                        className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-xs"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  {(editingListing.videos?.length || 0) < 3 && (
                    <button
                      onClick={() => {
                        const input = document.createElement('input');
                        input.type = 'file';
                        input.accept = 'video/*';
                        input.onchange = async (e) => {
                          const file = (e.target as HTMLInputElement).files?.[0];
                          if (!file) return;
                          
                          // Check video duration
                          const video = document.createElement('video');
                          video.preload = 'metadata';
                          const checkDuration = new Promise<boolean>((resolve) => {
                            video.onloadedmetadata = () => {
                              window.URL.revokeObjectURL(video.src);
                              if (video.duration > 120) {
                                alert((t.serviceProviderDashboard as any)?.videoTooLong || 'Video must be maximum 2 minutes');
                                resolve(false);
                              } else {
                                resolve(true);
                              }
                            };
                            video.onerror = () => resolve(false);
                          });
                          video.src = URL.createObjectURL(file);
                          const isValid = await checkDuration;
                          if (!isValid) return;
                          
                          if (file.size > 100 * 1024 * 1024) {
                            alert((t.serviceProviderDashboard as any)?.videoTooLarge || 'Video must be maximum 100MB');
                            return;
                          }
                          
                          setUploadingVideo(true);
                          try {
                            const app = getFirebaseApp();
                            const storage = getStorage(app);
                            const auth = getAuth(app);
                            if (!auth.currentUser) return;
                            const storageRef = ref(storage, `serviceListings/${auth.currentUser.uid}/videos/${Date.now()}_${file.name}`);
                            await uploadBytes(storageRef, file);
                            const downloadURL = await getDownloadURL(storageRef);
                            setEditingListing(prev => prev ? {
                              ...prev,
                              videos: [...(prev.videos || []), downloadURL],
                            } : null);
                          } catch (error) {
                            console.error('Error uploading video:', error);
                          } finally {
                            setUploadingVideo(false);
                          }
                        };
                        input.click();
                      }}
                      disabled={uploadingVideo}
                      className="w-24 h-20 border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center text-gray-400 hover:border-blue-400 hover:text-blue-400"
                    >
                      {uploadingVideo ? (
                        <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <>
                          <Plus className="w-5 h-5" />
                          <span className="text-xs mt-1">Video</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>

              {/* Active Toggle */}
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <span className="font-medium text-gray-900">{t.common.active}</span>
                <button
                  onClick={() => setEditingListing({ ...editingListing, isActive: !editingListing.isActive })}
                  className={`w-12 h-6 rounded-full transition-colors ${editingListing.isActive ? 'bg-green-600' : 'bg-gray-300'}`}
                >
                  <div className={`w-5 h-5 bg-white rounded-full shadow transform transition-transform ${editingListing.isActive ? 'translate-x-6' : 'translate-x-0.5'}`} />
                </button>
              </div>
            </div>
            
            <div className="p-6 border-t bg-gray-50 flex gap-3">
              <button
                onClick={() => setEditingListing(null)}
                className="flex-1 px-4 py-3 border border-gray-300 rounded-xl hover:bg-gray-100"
              >
                {t.common.cancel}
              </button>
              <button
                onClick={async () => {
                  if (!editingListing || !providerData?.id) return;
                  setSavingListing(true);
                  try {
                    const app = getFirebaseApp();
                    const db = getFirestore(app);
                    await updateDoc(doc(db, 'serviceListings', editingListing.id), {
                      title: editingListing.title,
                      description: editingListing.description,
                      price: editingListing.price,
                      priceType: editingListing.priceType,
                      images: editingListing.images || [],
                      videos: editingListing.videos || [],
                      isActive: editingListing.isActive,
                      updatedAt: new Date(),
                    });
                    setListings(listings.map(l => l.id === editingListing.id ? editingListing : l));
                    setEditingListing(null);
                  } catch (error) {
                    console.error('Error updating listing:', error);
                    alert((t.serviceProviderDashboard as any)?.errorSavingSettings || 'Error saving');
                  } finally {
                    setSavingListing(false);
                  }
                }}
                disabled={savingListing || !editingListing.title || !editingListing.price}
                className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {savingListing ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <CheckCircle className="w-5 h-5" />
                    {(t.serviceProviderDashboard as any)?.updateListing || 'Update Listing'}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FAB per notifiche richieste */}
      <ServiceProviderNotificationsFAB />

      {/* Product Form Modal */}
      {showProductForm && (
        <ProductFormModal
          product={editingProduct}
          serviceProviderId={providerData?.id || ''}
          categories={productCategories}
          onClose={() => {
            setShowProductForm(false);
            setEditingProduct(null);
          }}
          onSave={(newProduct: any) => {
            if (editingProduct) {
              setDeliveryProducts(prev => prev.map(p => p.id === newProduct.id ? newProduct : p));
            } else {
              setDeliveryProducts(prev => [...prev, newProduct]);
            }
            setShowProductForm(false);
            setEditingProduct(null);
          }}
          onCategoryAdded={(newCat: any) => {
            setProductCategories(prev => [...prev, newCat]);
          }}
        />
      )}

      {/* Schedule Service Dialog */}
      {showScheduleDialog && schedulingRequest && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-4">📅 Programma Intervento</h3>
            <p className="text-sm text-gray-600 mb-4">
              Imposta data e ora per l'intervento di <strong>{schedulingRequest.userName}</strong>
            </p>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Data Intervento</label>
                <input
                  type="date"
                  value={scheduleDate}
                  onChange={(e) => setScheduleDate(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white text-gray-900"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Ora Intervento</label>
                <input
                  type="time"
                  value={scheduleTime}
                  onChange={(e) => setScheduleTime(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white text-gray-900"
                />
              </div>
            </div>
            
            <div className="flex gap-3 mt-6">
              <button
                onClick={async () => {
                  if (!scheduleDate || !scheduleTime) {
                    alert('Inserisci data e ora');
                    return;
                  }
                  
                  try {
                    const app = getFirebaseApp();
                    const db = getFirestore(app);
                    await updateDoc(doc(db, 'serviceRequests', schedulingRequest.id), {
                      status: 'scheduled',
                      scheduledDate: scheduleDate,
                      scheduledTime: scheduleTime,
                      'timeline.scheduled': new Date(),
                      updatedAt: new Date()
                    });
                    
                    // Send notification to user
                    await addDoc(collection(db, 'notifications'), {
                      type: 'service_scheduled',
                      title: 'Intervento Programmato',
                      message: `Il tuo intervento è stato programmato per il ${scheduleDate} alle ${scheduleTime}`,
                      recipientId: schedulingRequest.userId,
                      senderId: providerData?.id,
                      senderName: providerData?.serviceName,
                      requestId: schedulingRequest.id,
                      scheduledDate: scheduleDate,
                      scheduledTime: scheduleTime,
                      read: false,
                      createdAt: new Date(),
                    });
                    
                    setShowScheduleDialog(false);
                    setSchedulingRequest(null);
                    setScheduleDate('');
                    setScheduleTime('09:00');
                  } catch (error) {
                    console.error('Error scheduling request:', error);
                    alert('Errore durante la programmazione');
                  }
                }}
                className="flex-1 bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 font-medium"
              >
                ✓ Conferma
              </button>
              <button
                onClick={() => {
                  setShowScheduleDialog(false);
                  setSchedulingRequest(null);
                  setScheduleDate('');
                  setScheduleTime('09:00');
                }}
                className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-lg hover:bg-gray-300 font-medium"
              >
                ✗ Annulla
              </button>
            </div>
          </div>
        </div>
      )}

      {showEtaDialog && etaRequest && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-4">🚗 In Arrivo</h3>
            <p className="text-sm text-gray-600 mb-4">
              Imposta tra quanti minuti arriverai dal cliente <strong>{etaRequest.userName}</strong>
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Minuti di arrivo</label>
                <input
                  type="number"
                  min={1}
                  step={1}
                  value={etaMinutes}
                  onChange={(e) => setEtaMinutes(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 bg-white text-gray-900"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={async () => {
                  const minutes = parseInt(etaMinutes, 10);
                  if (!Number.isFinite(minutes) || minutes <= 0) {
                    alert('Inserisci un numero di minuti valido');
                    return;
                  }

                  try {
                    const app = getFirebaseApp();
                    const db = getFirestore(app);
                    const estimatedArrival = new Date(Date.now() + minutes * 60000);
                    await updateDoc(doc(db, 'serviceRequests', etaRequest.id), {
                      status: 'on_the_way',
                      estimatedArrival: estimatedArrival,
                      'timeline.onTheWay': new Date(),
                      updatedAt: new Date()
                    });

                    setShowEtaDialog(false);
                    setEtaRequest(null);
                    setEtaMinutes('30');
                  } catch (error) {
                    console.error('Error updating request:', error);
                    alert('Errore durante l\'aggiornamento');
                  }
                }}
                className="flex-1 bg-orange-600 text-white py-3 rounded-lg hover:bg-orange-700 font-medium"
              >
                ✓ Conferma
              </button>
              <button
                onClick={() => {
                  setShowEtaDialog(false);
                  setEtaRequest(null);
                  setEtaMinutes('30');
                }}
                className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-lg hover:bg-gray-300 font-medium"
              >
                ✗ Annulla
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Product Form Modal Component for Service Providers
function ProductFormModal({ product, serviceProviderId, categories, onClose, onSave, onCategoryAdded }: any) {
  const [loading, setLoading] = useState(false);
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  
  const mergedCategories = [...(categories || [])];
  mergedCategories.sort((a, b) => (a.order || 99) - (b.order || 99));
  
  const [localCategories, setLocalCategories] = useState(mergedCategories);
  const [formData, setFormData] = useState({
    name: product?.name || '',
    description: product?.description || '',
    price: product?.price || 0,
    originalPrice: product?.originalPrice || 0,
    categoryId: product?.categoryId || mergedCategories[0]?.id || '',
    isNew: product?.isNew || false,
    isOffer: product?.isOffer || false,
    isForRent: product?.isForRent || false,
    notifyUsers: false,
    image: product?.image || '',
    images: product?.images || [],
    videos: product?.videos || [],
  });
  
  useEffect(() => {
    const merged = [...(categories || [])];
    merged.sort((a, b) => (a.order || 99) - (b.order || 99));
    setLocalCategories(merged);
  }, [categories]);
  
  const selectedCategoryName = localCategories.find((c: any) => c.id === formData.categoryId)?.name || 'Seleziona categoria';
  
  const handleSelectCategory = async (cat: any) => {
    setFormData({ ...formData, categoryId: cat.id });
    setShowCategoryDropdown(false);
  };

  const handleAddCategory = async () => {
    if (!newCatName.trim()) return;
    try {
      const app = getFirebaseApp();
      const db = getFirestore(app);
      const newId = newCatName.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
      const newOrder = localCategories.length + 1;
      await setDoc(doc(db, 'serviceProviders', serviceProviderId, 'categories', newId), {
        id: newId,
        name: newCatName.trim(),
        order: newOrder,
        isCustom: true,
      });
      const newCat = { id: newId, name: newCatName.trim(), order: newOrder };
      setLocalCategories([...localCategories, newCat]);
      setFormData({ ...formData, categoryId: newId });
      setNewCatName('');
      setShowNewCategory(false);
      if (onCategoryAdded) onCategoryAdded(newCat);
    } catch (e) {
      console.error('Error adding category:', e);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const app = getFirebaseApp();
      const db = getFirestore(app);
      
      const productId = product?.id || `prod_${Date.now()}`;
      const productData = {
        id: productId,
        name: formData.name,
        description: formData.description,
        price: formData.price,
        originalPrice: formData.isOffer ? formData.originalPrice : null,
        categoryId: formData.categoryId,
        isNew: formData.isNew,
        isOffer: formData.isOffer,
        isForRent: formData.isForRent,
        isAvailable: product?.isAvailable ?? true,
        image: formData.image || null,
        images: formData.images || [],
        videos: formData.videos || [],
        serviceProviderId: serviceProviderId,
        updatedAt: new Date(),
        createdAt: product?.createdAt || new Date(),
      };

      await setDoc(doc(db, 'serviceProviders', serviceProviderId, 'products', productId), productData, { merge: true });

      onSave(productData);
      
      if (formData.notifyUsers && (formData.isNew || formData.isOffer)) {
        console.log('Notifica utenti per nuovo prodotto/offerta');
      }
    } catch (error) {
      console.error('Error saving product:', error);
      alert('Errore nel salvare il prodotto');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <h3 className="text-2xl font-bold mb-6">
            {product ? 'Modifica Prodotto' : 'Nuovo Prodotto'}
          </h3>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Multiple Images Section */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                📸 Immagini Prodotto (fino a 3)
              </label>
              <div className="grid grid-cols-3 gap-4">
                {[0, 1, 2].map((index) => (
                  <div key={index} className="relative">
                    {formData.images[index] ? (
                      <div className="relative aspect-square rounded-lg overflow-hidden border-2 border-gray-200">
                        <img 
                          src={formData.images[index]} 
                          alt={`Immagine ${index + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const newImages = [...formData.images];
                            newImages.splice(index, 1);
                            setFormData({ ...formData, images: newImages, image: newImages[0] || '' });
                          }}
                          className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full hover:bg-red-600"
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <div className="aspect-square rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center bg-gray-50">
                        <ImageUpload
                          currentImage=""
                          onImageUploaded={(url) => {
                            const newImages = [...formData.images];
                            newImages[index] = url;
                            setFormData({ ...formData, images: newImages, image: newImages[0] || url });
                          }}
                          folder={`serviceProviders/${serviceProviderId}/products`}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <p className="text-xs text-gray-500 mt-2">
                💡 La prima immagine sarà usata come copertina
              </p>
            </div>

            {/* Multiple Videos Section */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                🎬 Video Prodotto (fino a 3)
              </label>
              <div className="grid grid-cols-3 gap-4">
                {[0, 1, 2].map((index) => (
                  <div key={index} className="relative">
                    {formData.videos[index] ? (
                      <div className="relative aspect-video rounded-lg overflow-hidden border-2 border-gray-200 bg-black">
                        <video 
                          src={formData.videos[index]} 
                          className="w-full h-full object-contain"
                          controls
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const newVideos = [...formData.videos];
                            newVideos.splice(index, 1);
                            setFormData({ ...formData, videos: newVideos });
                          }}
                          className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full hover:bg-red-600"
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <div className="aspect-video rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center bg-gray-50">
                        <button
                          type="button"
                          onClick={async () => {
                            const input = document.createElement('input');
                            input.type = 'file';
                            input.accept = 'video/*';
                            input.onchange = async (e) => {
                              const file = (e.target as HTMLInputElement).files?.[0];
                              if (!file) return;
                              
                              if (file.size > 100 * 1024 * 1024) {
                                alert('Il video deve essere massimo 100MB');
                                return;
                              }
                              
                              setLoading(true);
                              try {
                                const app = getFirebaseApp();
                                const storage = getStorage(app);
                                const auth = getAuth(app);
                                if (!auth.currentUser) return;
                                const storageRef = ref(storage, `serviceProviders/${serviceProviderId}/products/videos/${Date.now()}_${file.name}`);
                                await uploadBytes(storageRef, file);
                                const downloadURL = await getDownloadURL(storageRef);
                                const newVideos = [...formData.videos];
                                newVideos[index] = downloadURL;
                                setFormData({ ...formData, videos: newVideos });
                              } catch (error) {
                                console.error('Error uploading video:', error);
                                alert('Errore durante il caricamento del video');
                              } finally {
                                setLoading(false);
                              }
                            };
                            input.click();
                          }}
                          className="flex flex-col items-center justify-center gap-1 p-4 text-gray-400 hover:text-blue-500"
                        >
                          <Plus className="w-6 h-6" />
                          <span className="text-xs">Carica Video</span>
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <p className="text-xs text-gray-500 mt-2">
                💡 Carica fino a 3 video (max 100MB ciascuno)
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nome</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-900"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Descrizione</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-900"
                rows={3}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Categoria</label>
              {!showNewCategory ? (
                <div className="flex gap-2">
                  <div className="flex-1 relative">
                    <button
                      type="button"
                      onClick={() => setShowCategoryDropdown(!showCategoryDropdown)}
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg bg-white text-left flex items-center justify-between hover:border-blue-400 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <span className={formData.categoryId ? 'text-gray-900' : 'text-gray-500'}>
                        {selectedCategoryName}
                      </span>
                      <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform ${showCategoryDropdown ? 'rotate-180' : ''}`} />
                    </button>
                    
                    {showCategoryDropdown && (
                      <div className="absolute z-50 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-xl max-h-60 overflow-y-auto">
                        {localCategories.map((cat: any) => (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => handleSelectCategory(cat)}
                            className={`w-full px-4 py-3 text-left hover:bg-blue-50 flex items-center justify-between transition-colors ${
                              formData.categoryId === cat.id ? 'bg-blue-50 text-blue-600' : 'text-gray-700'
                            }`}
                          >
                            <span className="font-medium">{cat.name}</span>
                            {formData.categoryId === cat.id && (
                              <span className="text-blue-600">✓</span>
                            )}
                          </button>
                        ))}
                        {localCategories.length === 0 && (
                          <div className="px-4 py-4 text-center">
                            <p className="text-gray-500 mb-2">Nessuna categoria disponibile</p>
                            <button
                              type="button"
                              onClick={() => { setShowNewCategory(true); setShowCategoryDropdown(false); }}
                              className="text-blue-600 font-medium hover:text-blue-700"
                            >
                              + Aggiungi la prima categoria
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  
                  <button
                    type="button"
                    onClick={() => { setShowNewCategory(true); setShowCategoryDropdown(false); }}
                    className="px-4 py-2.5 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200 font-medium whitespace-nowrap transition-colors"
                  >
                    + Nuova
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white text-gray-900"
                    placeholder="Nome categoria..."
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={handleAddCategory}
                    className="px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors"
                  >
                    Aggiungi
                  </button>
                  <button
                    type="button"
                    onClick={() => { setShowNewCategory(false); setNewCatName(''); }}
                    className="px-4 py-2.5 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 font-medium transition-colors"
                  >
                    Annulla
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Prezzo (€)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-900"
                  required
                />
              </div>
              {formData.isOffer && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Prezzo Originale (€)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.originalPrice}
                    onChange={(e) => setFormData({ ...formData, originalPrice: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-900"
                  />
                </div>
              )}
            </div>

            <div className="space-y-3 pt-4 border-t">
              <label className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  checked={formData.isForRent}
                  onChange={(e) => setFormData({ ...formData, isForRent: e.target.checked })}
                  className="w-4 h-4 text-purple-600 rounded focus:ring-purple-500"
                />
                <span className="text-sm font-medium text-gray-700">🏷️ Prodotto in affitto (invece che in vendita)</span>
              </label>

              <label className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  checked={formData.isNew}
                  onChange={(e) => setFormData({ ...formData, isNew: e.target.checked })}
                  className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                />
                <span className="text-sm font-medium text-gray-700">🆕 Questo è un nuovo prodotto</span>
              </label>

              <label className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  checked={formData.isOffer}
                  onChange={(e) => setFormData({ ...formData, isOffer: e.target.checked })}
                  className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                />
                <span className="text-sm font-medium text-gray-700">🔥 Questo è un'offerta speciale</span>
              </label>

              {(formData.isNew || formData.isOffer) && (
                <label className="flex items-center space-x-3 ml-4">
                  <input
                    type="checkbox"
                    checked={formData.notifyUsers}
                    onChange={(e) => setFormData({ ...formData, notifyUsers: e.target.checked })}
                    className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                  />
                  <span className="text-sm font-medium text-gray-700">🔔 Notifica utenti (invia push notification)</span>
                </label>
              )}
            </div>

            <div className="flex space-x-3 pt-6">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 font-medium disabled:opacity-50"
              >
                {loading ? '⏳ Salvataggio...' : '💾 Salva'}
              </button>
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-lg hover:bg-gray-300 font-medium disabled:opacity-50"
              >
                ❌ Annulla
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
