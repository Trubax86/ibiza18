import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Star, MapPin, Phone, Mail, Wrench, MessageCircle, Instagram, Facebook, ShoppingCart, Send, Play, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { getFirestore, doc, getDoc, collection, getDocs, query, where, onSnapshot } from 'firebase/firestore';
import { getApp } from 'firebase/app';
import { useLanguage } from '../i18n/LanguageContext';
import { useCart } from '../context/CartContext';
import ServiceCartPanel from '../components/ServiceCartPanel';
import { useTheme } from '../context/ThemeContext';

// Placeholder images for services without images
const placeholderImages = [
  'https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=800',
  'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=800',
  'https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=800',
  'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800',
];

const getPlaceholderImage = (id: string): string => {
  const hash = id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return placeholderImages[hash % placeholderImages.length];
};

interface ServiceProvider {
  id: string;
  serviceName: string;
  firstName: string;
  lastName: string;
  serviceType: string;
  customServiceType?: string;
  serviceDescription?: string;
  hourlyRate?: number;
  rating: number;
  totalJobs: number;
  phone?: string;
  email?: string;
  profilePhoto?: string;
  heroImage?: string;
  heroImages?: string[];
  cardImage?: string;
  zoneName?: string;
  isActive: boolean;
  acceptsCash: boolean;
  hasDeliveryProducts?: boolean;
  // Privacy settings
  showPhone?: boolean;
  showWhatsApp?: boolean;
  showEmail?: boolean;
  instagramUrl?: string;
  facebookUrl?: string;
  showInstagram?: boolean;
  showFacebook?: boolean;
}

interface ServiceListing {
  id: string;
  title: string;
  description: string;
  price: number;
  priceType: 'hourly' | 'fixed' | 'starting_from';
  images: string[];
  videos: string[];
  isActive: boolean;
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
  images?: string[];
  videos?: string[];
}

interface ProductCategory {
  id: string;
  name: string;
  order: number;
}

export default function ServiceDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { isDark } = useTheme();
  const { addServiceItem, getServiceItemCount } = useCart();
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [provider, setProvider] = useState<ServiceProvider | null>(null);
  const [listings, setListings] = useState<ServiceListing[]>([]);
  const [deliveryProducts, setDeliveryProducts] = useState<DeliveryProduct[]>([]);
  const [productCategories, setProductCategories] = useState<ProductCategory[]>([]);
  const [addedToCart, setAddedToCart] = useState<string | null>(null);
  const [selectedListing, setSelectedListing] = useState<ServiceListing | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<DeliveryProduct | null>(null);
  const [currentMediaIndex, setCurrentMediaIndex] = useState(0);
  const [productMediaIndex, setProductMediaIndex] = useState(0);
  const [heroSlideIndex, setHeroSlideIndex] = useState(0);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [showInactiveDialog, setShowInactiveDialog] = useState(false);
  const [reviews, setReviews] = useState<any[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);

  const reviewsCount = reviews.length;
  const reviewsAverage = reviewsCount > 0
    ? (reviews.reduce((acc, r) => acc + (typeof r.rating === 'number' ? r.rating : 0), 0) / reviewsCount)
    : 0;
  const displayRating = reviewsCount > 0 ? reviewsAverage : (provider?.rating || 0);
  const displayTotal = reviewsCount > 0 ? reviewsCount : (provider?.totalJobs || 0);

  const handleAddToCart = (item: Parameters<typeof addServiceItem>[0]) => {
    addServiceItem(item);
    setAddedToCart(item.serviceId);
    setTimeout(() => setAddedToCart(null), 2000);
  };

  const formatReviewDate = (dateValue: any) => {
    if (!dateValue) return '';
    try {
      if (dateValue?.toDate && typeof dateValue.toDate === 'function') {
        return dateValue.toDate().toLocaleDateString('it-IT');
      }
      if (dateValue instanceof Date) {
        return dateValue.toLocaleDateString('it-IT');
      }
      const d = new Date(dateValue);
      if (!isNaN(d.getTime())) return d.toLocaleDateString('it-IT');
    } catch {
      // ignore
    }
    return '';
  };

  const renderSmallStars = (ratingValue: any) => {
    const value = typeof ratingValue === 'number' ? ratingValue : Number(ratingValue || 0);
    const rounded = Math.max(0, Math.min(5, Math.round(value)));
    return (
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <Star
            key={n}
            className={`w-4 h-4 ${n <= rounded ? 'fill-yellow-400 text-yellow-400' : (isDark ? 'text-gray-600' : 'text-gray-300')}`}
          />
        ))}
      </div>
    );
  };

  // Hero images slider
  const heroImages = provider?.heroImages && provider.heroImages.length > 0 
    ? provider.heroImages 
    : (provider?.heroImage ? [provider.heroImage] : []);

  useEffect(() => {
    if (heroImages.length <= 1) return;

    const interval = setInterval(() => {
      setHeroSlideIndex((prev) => (prev + 1) % heroImages.length);
    }, 5000);

    return () => clearInterval(interval);
  }, [heroImages.length]);

  useEffect(() => {
    loadServiceProvider();
  }, [id]);

  useEffect(() => {
    const loadReviews = async () => {
      if (!id) return;
      setLoadingReviews(true);
      try {
        let app;
        try {
          app = getApp();
        } catch {
          setLoadingReviews(false);
          return;
        }
        const db = getFirestore(app);
        const reviewsQuery = query(
          collection(db, 'ratings'),
          where('type', '==', 'service_provider'),
          where('targetId', '==', id)
        );
        const reviewsSnapshot = await getDocs(reviewsQuery);
        const items: any[] = [];
        reviewsSnapshot.forEach((d) => {
          items.push({ id: d.id, ...d.data() });
        });
        items.sort((a, b) => {
          const aTime = new Date(a.createdAt || 0).getTime();
          const bTime = new Date(b.createdAt || 0).getTime();
          return bTime - aTime;
        });
        setReviews(items);
      } catch (error) {
        console.error('Error loading reviews:', error);
      } finally {
        setLoadingReviews(false);
      }
    };

    loadReviews();
  }, [id]);

  // Real-time listener for isActive changes
  useEffect(() => {
    if (!id) return;

    let unsubscribe: (() => void) | null = null;

    const setupListener = async () => {
      try {
        let app;
        try {
          app = getApp();
        } catch {
          return;
        }
        const db = getFirestore(app);

        // Listen to service provider document for isActive changes
        unsubscribe = onSnapshot(doc(db, 'serviceProviders', id), (docSnapshot) => {
          if (docSnapshot.exists()) {
            const data = docSnapshot.data();
            const newIsActive = data.isActive !== false;
            
            setProvider(prev => {
              // Show dialog if provider becomes inactive while user is viewing
              if (prev && prev.isActive && !newIsActive) {
                setShowInactiveDialog(true);
              }
              return prev ? { ...prev, isActive: newIsActive } : null;
            });
          }
        });
      } catch (error) {
        console.error('Error setting up real-time listener:', error);
      }
    };

    setupListener();

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [id]);

  const loadServiceProvider = async () => {
    if (!id) return;
    
    try {
      let app;
      try {
        app = getApp();
      } catch (error) {
        const { initializeFirebase } = await import('../services/firebaseAuth');
        await initializeFirebase();
        app = getApp();
      }

      const db = getFirestore(app);
      
      // Carica dati service provider dalla collection pubblica
      const providerDoc = await getDoc(doc(db, 'serviceProviders', id));
      
      if (providerDoc.exists()) {
        const data = providerDoc.data();
        setProvider({
          id: providerDoc.id,
          serviceName: data.serviceName || `${data.firstName} ${data.lastName}`,
          firstName: data.firstName || '',
          lastName: data.lastName || '',
          serviceType: data.serviceType || 'other',
          customServiceType: data.customServiceType,
          serviceDescription: data.serviceDescription,
          hourlyRate: data.hourlyRate,
          rating: data.rating || 0,
          totalJobs: data.totalJobs || 0,
          zoneName: data.zoneName,
          phone: data.phone || data.phoneNumber,
          email: data.email,
          profilePhoto: data.profilePhoto,
          heroImage: data.heroImage,
          heroImages: data.heroImages || [],
          cardImage: data.cardImage,
          isActive: data.isActive !== false,
          acceptsCash: data.acceptsCash !== false,
          hasDeliveryProducts: data.hasDeliveryProducts === true,
          // Privacy settings (default to true if not set)
          showPhone: data.showPhone !== false,
          showWhatsApp: data.showWhatsApp !== false,
          showEmail: data.showEmail !== false,
          instagramUrl: data.instagramUrl,
          facebookUrl: data.facebookUrl,
          showInstagram: data.showInstagram === true,
          showFacebook: data.showFacebook === true,
        });
        
        // Carica annunci/servizi del provider
        try {
          const listingsQuery = query(
            collection(db, 'serviceListings'),
            where('providerId', '==', id),
            where('isActive', '==', true)
          );
          const listingsSnapshot = await getDocs(listingsQuery);
          const listingsData: ServiceListing[] = [];
          listingsSnapshot.forEach((docSnap) => {
            const data = docSnap.data();
            listingsData.push({
              id: docSnap.id,
              title: data.title,
              description: data.description,
              price: data.price,
              priceType: data.priceType,
              images: data.images || [],
              videos: data.videos || [],
              isActive: data.isActive,
            });
          });
          setListings(listingsData);
        } catch (e) {
          console.log('No listings found:', e);
        }

        // Carica prodotti delivery se hasDeliveryProducts è true
        if (data.hasDeliveryProducts === true) {
          console.log('Service provider has delivery products enabled, loading...');
          try {
            // Carica categorie
            const categoriesSnapshot = await getDocs(collection(db, 'serviceProviders', id, 'categories'));
            const categoriesData: ProductCategory[] = [];
            categoriesSnapshot.forEach((docSnap) => {
              const catData = docSnap.data();
              categoriesData.push({
                id: docSnap.id,
                name: catData.name,
                order: catData.order || 99,
              });
            });
            categoriesData.sort((a, b) => a.order - b.order);
            setProductCategories(categoriesData);
            console.log(`Loaded ${categoriesData.length} product categories:`, categoriesData);

            // Carica prodotti
            const productsSnapshot = await getDocs(collection(db, 'serviceProviders', id, 'products'));
            const productsData: DeliveryProduct[] = [];
            productsSnapshot.forEach((docSnap) => {
              const prodData = docSnap.data();
              productsData.push({
                id: docSnap.id,
                name: prodData.name,
                description: prodData.description,
                price: prodData.price,
                originalPrice: prodData.originalPrice,
                categoryId: prodData.categoryId,
                isAvailable: prodData.isAvailable !== false,
                isNew: prodData.isNew === true,
                isOffer: prodData.isOffer === true,
                isForRent: prodData.isForRent === true,
                image: prodData.image,
                images: prodData.images || [],
                videos: prodData.videos || [],
              });
            });
            const availableProducts = productsData.filter(p => p.isAvailable);
            setDeliveryProducts(availableProducts);
            console.log(`Loaded ${productsData.length} total products, ${availableProducts.length} available:`, availableProducts);
          } catch (e) {
            console.error('Error loading delivery products:', e);
          }
        } else {
          console.log('Service provider does not have delivery products enabled');
        }
      }
    } catch (error) {
      console.error('Error loading service provider:', error);
    } finally {
      setLoading(false);
    }
  };

  const getServiceTypeLabel = (type: string) => {
    const serviceTypes: Record<string, string> = {
      plumber: 'Idraulico',
      electrician: 'Elettricista',
      mason: 'Muratore',
      painter: 'Imbianchino',
      gardener: 'Giardiniere',
      mechanic: 'Meccanico',
      carpenter: 'Falegname',
      chef: 'Chef a Domicilio',
      personal_trainer: 'Personal Trainer',
      beautician: 'Estetista',
      hairdresser: 'Parrucchiere',
      dj: 'DJ',
      musician: 'Musicista',
      dancer: 'Ballerino',
      photographer: 'Fotografo',
      videomaker: 'Videomaker',
      babysitter: 'Babysitter',
      caregiver: 'Badante',
      pet_sitter: 'Dog Sitter',
      roadside_assistance: 'Soccorso Stradale',
      other: provider?.customServiceType || 'Servizio',
    };
    return serviceTypes[type] || type;
  };

  const handleContact = (method: 'phone' | 'whatsapp' | 'email') => {
    if (!provider) return;
    
    switch (method) {
      case 'phone':
        if (provider.phone) window.location.href = `tel:${provider.phone}`;
        break;
      case 'whatsapp':
        if (provider.phone) {
          const cleanPhone = provider.phone.replace(/\D/g, '');
          const whatsappMsg = encodeURIComponent((t.serviceProviderDashboard as any)?.whatsappMessage || 'Hi, I saw your profile on Ibiza and would like information about your services.');
          window.open(`https://wa.me/${cleanPhone}?text=${whatsappMsg}`, '_blank');
        }
        break;
      case 'email':
        if (provider.email) window.location.href = `mailto:${provider.email}?subject=${encodeURIComponent((t.serviceProviderDashboard as any)?.emailSubject || 'Service information request')}`;
        break;
    }
  };

  if (loading) {
    return (
      <div className={`flex items-center justify-center h-screen ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
        <div className="text-center">
          <div className={`animate-spin rounded-full h-12 w-12 border-b-2 mx-auto mb-4 ${isDark ? 'border-amber-500' : 'border-blue-500'}`}></div>
          <div className={`text-xl ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{t.common.loading}</div>
        </div>
      </div>
    );
  }

  if (!provider) {
    return (
      <div className={`flex items-center justify-center h-screen ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
        <div className="text-center">
          <Wrench className={`w-16 h-16 mx-auto mb-4 ${isDark ? 'text-gray-600' : 'text-gray-300'}`} />
          <h2 className={`text-xl font-bold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>{(t.serviceProviderDashboard as any)?.serviceNotFound || 'Service not found'}</h2>
          <p className={`mb-4 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{(t.serviceProviderDashboard as any)?.serviceNotAvailable || 'The requested service does not exist or is no longer available.'}</p>
          <button
            onClick={() => navigate('/app')}
            className={`px-6 py-2 rounded-lg ${isDark ? 'bg-amber-500 text-gray-900 hover:bg-amber-400' : 'bg-blue-600 text-white hover:bg-blue-700'}`}
          >
            {(t.serviceProviderDashboard as any)?.backToHome || 'Back to Home'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen transition-colors ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
      {/* Hero Header with Slider */}
      <div className={`relative h-64 ${isDark ? 'bg-gray-800' : 'bg-gray-300'}`}>
        {heroImages.length > 0 ? (
          <>
            {heroImages.map((img, index) => (
              <div
                key={index}
                className="absolute inset-0 transition-opacity duration-1000 ease-in-out"
                style={{
                  opacity: index === heroSlideIndex ? 1 : 0,
                  zIndex: index === heroSlideIndex ? 1 : 0,
                }}
              >
                <img src={img} alt={`${provider.serviceName} ${index + 1}`} className="w-full h-full object-cover" />
              </div>
            ))}
            
            {/* Slide Indicators */}
            {heroImages.length > 1 && (
              <div className="absolute bottom-4 right-4 flex gap-2 z-10">
                {heroImages.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setHeroSlideIndex(index)}
                    className={`w-2 h-2 rounded-full transition-all ${
                      index === heroSlideIndex ? 'bg-white w-6' : 'bg-white/50'
                    }`}
                    aria-label={`Go to slide ${index + 1}`}
                  />
                ))}
              </div>
            )}
          </>
        ) : provider.cardImage ? (
          <img src={provider.cardImage} alt={provider.serviceName} className="w-full h-full object-cover" />
        ) : (
          <img src={getPlaceholderImage(provider.id)} alt={provider.serviceName} className="w-full h-full object-cover" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
        
        {/* Back button */}
        <button
          onClick={() => navigate('/app')}
          className={`absolute top-4 left-4 p-2 rounded-full shadow-lg transition-colors z-50 ${isDark ? 'bg-gray-800/90 hover:bg-gray-800 text-white' : 'bg-white/90 hover:bg-white'}`}
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        
        {/* Service info overlay */}
        <div className="absolute bottom-0 left-0 right-0 p-6 text-white z-20">
          {/* Extended semi-transparent panel covering entire width including logo */}
          <div className="absolute inset-0 bg-gradient-to-l from-black/20 via-black/15 to-black/10 backdrop-blur-[2px]" />
          
          <div className="relative flex items-start gap-4">
            {/* Profile Photo with gradient background inside border */}
            <div className="relative flex-shrink-0 drop-shadow-[0_0_6px_rgba(255,255,255,0.25)]">
              {/* Gradient inside the white border */}
              <div className="absolute inset-0 bg-gradient-to-br from-white/85 via-white/70 to-white/55 rounded-xl backdrop-blur-sm" />
              {provider.profilePhoto ? (
                <img src={provider.profilePhoto} alt={provider.serviceName} className="w-16 h-16 rounded-xl object-cover border-2 border-white shadow-lg relative z-10" />
              ) : (
                <div className="w-16 h-16 rounded-xl bg-blue-100 border-2 border-white shadow-lg flex items-center justify-center relative z-10">
                  <Wrench className="w-8 h-8 text-blue-500" />
                </div>
              )}
            </div>
            
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl md:text-3xl font-bold mb-1 drop-shadow-[0_2px_4px_rgba(0,0,0,0.3)]">{provider.serviceName}</h1>
              
              {/* Service type with rating on the right */}
              <div className="flex items-center justify-between mb-2">
                <p className="text-white/80 drop-shadow-[0_1px_3px_rgba(0,0,0,0.3)]">{getServiceTypeLabel(provider.serviceType)}</p>
                <div className="flex items-center space-x-1 drop-shadow-[0_1px_3px_rgba(0,0,0,0.3)]">
                  <Star className="w-4 h-4 text-yellow-400 fill-current drop-shadow-[0_1px_2px_rgba(0,0,0,0.4)]" />
                  <span className="font-medium">{displayRating.toFixed(1)}</span>
                  <span className="text-white/60 text-sm">({displayTotal})</span>
                </div>
              </div>
              
              {/* Zone and hourly rate */}
              <div className="flex items-center space-x-4 text-sm drop-shadow-[0_1px_3px_rgba(0,0,0,0.3)]">
                {provider.zoneName && (
                  <div className="flex items-center space-x-1">
                    <MapPin className="w-4 h-4" />
                    <span>{provider.zoneName}</span>
                  </div>
                )}
                {provider.hourlyRate && (
                  <div className="flex items-center space-x-1">
                    <span className="font-bold">€{provider.hourlyRate}/h</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Info bar */}
      <div className={`border-b px-6 py-3 flex items-center justify-between ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white'}`}>
        <div className={`text-sm flex items-center gap-4 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
          {provider.isActive ? (
            <span className="flex items-center gap-1 text-green-500">
              <span className="w-2 h-2 bg-green-500 rounded-full"></span>
              {(t.serviceProviderDashboard as any)?.available || 'Available'}
            </span>
          ) : (
            <span className="flex items-center gap-1 text-red-500 font-medium">
              <span className="w-2 h-2 bg-red-500 rounded-full"></span>
              {(t.serviceProviderDashboard as any)?.unavailable || 'Unavailable'}
            </span>
          )}
          {provider.acceptsCash && (
            <span>💵 {(t.serviceProviderDashboard as any)?.acceptsCashPayment || 'Accepts cash'}</span>
          )}
          <span>💳 {(t.serviceProviderDashboard as any)?.cardPayment || 'Card payment'}</span>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-32">
        {/* Service Description */}
        {provider.serviceDescription && (
          <div className={`rounded-xl shadow-sm p-6 mb-6 ${isDark ? 'bg-gray-800 border border-gray-700' : 'bg-white'}`}>
            <h3 className={`font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>{(t.serviceProviderDashboard as any)?.description || 'Description'}</h3>
            <p className={`whitespace-pre-wrap ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{provider.serviceDescription}</p>
          </div>
        )}

        {/* Services and Products Combined Section */}
        <div className={`rounded-xl shadow-sm p-6 mb-6 ${isDark ? 'bg-gray-800 border border-gray-700' : 'bg-white'}`}>
          <h3 className={`font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
            {deliveryProducts.length > 0 ? '🛠️ Servizi e 📦 Prodotti' : '🛠️ Servizi Disponibili'}
          </h3>
          
          {(listings.length > 0 || deliveryProducts.length > 0) ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Service Listings */}
              {listings.map((listing) => (
                <div 
                  key={listing.id} 
                  className={`border rounded-lg overflow-hidden hover:shadow-md transition-shadow cursor-pointer ${
                    isDark ? 'border-gray-700 bg-gray-800 hover:bg-gray-700/60' : 'border-gray-200 bg-white'
                  } ${!provider.isActive ? 'opacity-60' : ''}`}
                  onClick={() => {
                    if (!provider.isActive) {
                      setShowInactiveDialog(true);
                      return;
                    }
                    setSelectedListing(listing);
                    setCurrentMediaIndex(0);
                    setIsVideoPlaying(false);
                  }}
                >
                  <div className="relative">
                    {listing.images[0] ? (
                      <img
                        src={listing.images[0]}
                        alt={listing.title}
                        className={`w-full h-40 object-cover ${!provider.isActive ? 'grayscale' : ''}`}
                      />
                    ) : (
                      <div className="w-full h-40 bg-gradient-to-br from-blue-100 to-indigo-100 flex items-center justify-center">
                        <Wrench className="w-12 h-12 text-blue-400" />
                      </div>
                    )}
                    {/* Media count badges */}
                    <div className="absolute top-2 left-2 flex gap-1">
                      {listing.images.length > 1 && (
                        <span className="px-2 py-1 bg-black/60 backdrop-blur-sm text-white text-xs rounded-full flex items-center gap-1">
                          📷 {listing.images.length}
                        </span>
                      )}
                      {listing.videos && listing.videos.length > 0 && (
                        <span className="px-2 py-1 bg-red-500/80 backdrop-blur-sm text-white text-xs rounded-full flex items-center gap-1">
                          🎬 {listing.videos.length}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="p-4">
                    <h4 className={`font-semibold text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>{listing.title}</h4>
                    <p className={`text-sm mt-1 line-clamp-2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{listing.description}</p>
                    <div className="mt-4 flex items-center justify-between">
                      <div>
                        <span className={`text-xl font-bold ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>
                          €{listing.price}
                        </span>
                        <span className={`text-sm ml-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                          {listing.priceType === 'hourly' && ((t.serviceProviderDashboard as any)?.perHour || '/hour')}
                          {listing.priceType === 'starting_from' && ` ${(t.serviceProviderDashboard as any)?.startingFrom || '(from)'}`}
                          {listing.priceType === 'fixed' && ` ${(t.serviceProviderDashboard as any)?.fixedPrice || '(fixed)'}`}
                        </span>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!provider.isActive) {
                            setShowInactiveDialog(true);
                            return;
                          }
                          handleAddToCart({
                            serviceId: listing.id,
                            serviceName: provider.serviceName,
                            providerId: provider.id,
                            providerName: provider.serviceName,
                            title: listing.title,
                            description: listing.description,
                            price: listing.price,
                            priceType: listing.priceType,
                            hours: 1,
                            image: listing.images[0],
                          });
                        }}
                        disabled={!provider.isActive}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors font-medium ${
                          !provider.isActive
                            ? 'bg-gray-400 text-white cursor-not-allowed'
                            : addedToCart === listing.id 
                              ? 'bg-green-600 text-white' 
                              : 'bg-blue-600 text-white hover:bg-blue-700'
                        }`}
                      >
                        <ShoppingCart className="w-4 h-4" />
                        {addedToCart === listing.id ? ((t.serviceProviderDashboard as any)?.added || 'Added!') : ((t.serviceProviderDashboard as any)?.add || 'Add')}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              
              {/* Delivery Products */}
              {deliveryProducts.map((product) => {
                const category = productCategories.find(c => c.id === product.categoryId);
                return (
                  <div 
                    key={product.id} 
                    className={`border rounded-lg overflow-hidden hover:shadow-md transition-shadow cursor-pointer ${
                      isDark ? 'border-gray-700 bg-gray-800 hover:bg-gray-700/60' : 'border-gray-200 bg-white'
                    } ${!provider.isActive ? 'opacity-60' : ''}`}
                    onClick={() => {
                      if (!provider.isActive) {
                        setShowInactiveDialog(true);
                        return;
                      }
                      setSelectedProduct(product);
                    }}
                  >
                    <div className="relative">
                      {product.image ? (
                        <img
                          src={product.image}
                          alt={product.name}
                          className={`w-full h-40 object-cover ${!provider.isActive ? 'grayscale' : ''}`}
                        />
                      ) : (
                        <div className="w-full h-40 bg-gradient-to-br from-amber-100 to-orange-100 flex items-center justify-center">
                          <ShoppingCart className="w-12 h-12 text-amber-400" />
                        </div>
                      )}
                      {/* Badges */}
                      <div className="absolute top-2 left-2 flex gap-1 flex-wrap">
                        <span className={`px-2 py-1 text-white text-xs rounded-full font-medium ${
                          product.isForRent ? 'bg-purple-500/90' : 'bg-amber-500/90'
                        }`}>
                          {product.isForRent ? '🏷️ Affitto' : '📦 Prodotto'}
                        </span>
                        {product.isNew && (
                          <span className="px-2 py-1 bg-green-500 text-white text-xs rounded-full font-medium">
                            🆕 Nuovo
                          </span>
                        )}
                        {product.isOffer && (
                          <span className="px-2 py-1 bg-red-500 text-white text-xs rounded-full font-medium">
                            🔥 Offerta
                          </span>
                        )}
                      </div>
                      {category && (
                        <div className="absolute top-2 right-2">
                          <span className={`px-2 py-1 text-xs rounded-full font-medium ${
                            isDark ? 'bg-gray-900/80 text-white' : 'bg-white/90 text-gray-700'
                          }`}>
                            {category.name}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="p-4">
                      <h4 className={`font-semibold text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>{product.name}</h4>
                      <p className={`text-sm mt-1 line-clamp-2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{product.description}</p>
                      <div className="mt-4 flex items-center justify-between">
                        <div>
                          {product.isOffer && product.originalPrice ? (
                            <div className="flex items-center gap-2">
                              <span className={`text-xl font-bold ${isDark ? 'text-red-400' : 'text-red-600'}`}>
                                €{product.price.toFixed(2)}
                              </span>
                              <span className={`text-sm line-through ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                                €{product.originalPrice.toFixed(2)}
                              </span>
                            </div>
                          ) : (
                            <span className={`text-xl font-bold ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>
                              €{product.price.toFixed(2)}
                            </span>
                          )}
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (!provider.isActive) {
                              setShowInactiveDialog(true);
                              return;
                            }
                            handleAddToCart({
                              serviceId: `product_${product.id}`,
                              serviceName: provider.serviceName,
                              providerId: provider.id,
                              providerName: provider.serviceName,
                              title: product.name,
                              description: product.description,
                              price: product.price,
                              priceType: 'fixed',
                              hours: 1,
                              image: product.image,
                            });
                          }}
                          disabled={!provider.isActive}
                          className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors font-medium ${
                            !provider.isActive
                              ? 'bg-gray-400 text-white cursor-not-allowed'
                              : addedToCart === `product_${product.id}` 
                                ? 'bg-green-600 text-white' 
                                : 'bg-blue-600 text-white hover:bg-blue-700'
                          }`}
                        >
                          <ShoppingCart className="w-4 h-4" />
                          {addedToCart === `product_${product.id}` ? ((t.serviceProviderDashboard as any)?.added || 'Added!') : ((t.serviceProviderDashboard as any)?.add || 'Add')}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* Default service card when no listings exist */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className={`border rounded-lg overflow-hidden hover:shadow-md transition-shadow ${
                isDark ? 'border-gray-700 bg-gray-800 hover:bg-gray-700/60' : 'border-gray-200 bg-white'
              } ${!provider.isActive ? 'opacity-60' : ''}`}>
                <div className={`w-full h-40 bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center ${
                  !provider.isActive ? 'grayscale' : ''
                }`}>
                  <Wrench className="w-16 h-16 text-white" />
                </div>
                <div className="p-4">
                  <h4 className={`font-semibold text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>{getServiceTypeLabel(provider.serviceType)}</h4>
                  <p className={`text-sm mt-1 line-clamp-2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    {provider.serviceDescription || `${(t.serviceProviderDashboard as any)?.professionalService || 'Professional service of'} ${getServiceTypeLabel(provider.serviceType).toLowerCase()}`}
                  </p>
                  <div className="mt-4 flex items-center justify-between">
                    <div>
                      {provider.hourlyRate ? (
                        <>
                          <span className={`text-xl font-bold ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>
                            €{provider.hourlyRate}
                          </span>
                          <span className={`text-sm ml-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            {(t.serviceProviderDashboard as any)?.perHour || '/hour'}
                          </span>
                        </>
                      ) : (
                        <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                          {(t.serviceProviderDashboard as any)?.priceToAgree || 'Price to be agreed'}
                        </span>
                      )}
                    </div>
                    <button
                      onClick={() => {
                        if (!provider.isActive) {
                          setShowInactiveDialog(true);
                          return;
                        }
                        handleAddToCart({
                          serviceId: `default_${provider.id}`,
                          serviceName: provider.serviceName,
                          providerId: provider.id,
                          providerName: provider.serviceName,
                          title: getServiceTypeLabel(provider.serviceType),
                          description: provider.serviceDescription || `Servizio di ${getServiceTypeLabel(provider.serviceType).toLowerCase()}`,
                          price: provider.hourlyRate || 0,
                          priceType: 'hourly',
                          hours: 1,
                        });
                      }}
                      disabled={!provider.isActive}
                      className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors font-medium ${
                        !provider.isActive
                          ? 'bg-gray-400 text-white cursor-not-allowed'
                          : addedToCart === `default_${provider.id}` 
                            ? 'bg-green-600 text-white' 
                            : 'bg-blue-600 text-white hover:bg-blue-700'
                      }`}
                    >
                      <ShoppingCart className="w-4 h-4" />
                      {addedToCart === `default_${provider.id}` ? ((t.serviceProviderDashboard as any)?.added || 'Added!') : ((t.serviceProviderDashboard as any)?.add || 'Add')}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Reviews */}
        <div className={`rounded-xl shadow-sm p-6 mb-6 ${isDark ? 'bg-gray-800 border border-gray-700' : 'bg-white'}`}>
          <div className="flex items-center justify-between gap-4 mb-4">
            <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>⭐ Recensioni</h3>
            <div className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
              ⭐ {displayRating.toFixed(1)} • {displayTotal} {(t.serviceProviderDashboard as any)?.jobs || 'lavori'}
            </div>
          </div>

          {loadingReviews ? (
            <div className={isDark ? 'text-gray-400' : 'text-gray-600'}>{t.common.loading}</div>
          ) : reviews.length === 0 ? (
            <div className={isDark ? 'text-gray-400' : 'text-gray-600'}>Nessuna recensione ancora.</div>
          ) : (
            <div className="space-y-4">
              {reviews.slice(0, 20).map((r) => (
                <div
                  key={r.id}
                  className={`rounded-lg p-4 border ${isDark ? 'border-gray-700 bg-gray-800/60' : 'border-gray-200 bg-gray-50'}`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-3">
                        {(() => {
                          const thumb =
                            r.itemImage ||
                            (provider
                              ? (provider.cardImage ||
                                  provider.profilePhoto ||
                                  provider.heroImage ||
                                  getPlaceholderImage(provider.id))
                              : undefined);

                          if (thumb) {
                            return (
                              <img
                                src={thumb}
                                alt={r.itemName || provider?.serviceName || 'Articolo'}
                                className="w-10 h-10 rounded-lg object-cover"
                              />
                            );
                          }

                          return (
                            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${isDark ? 'bg-gray-700 text-gray-300' : 'bg-gray-200 text-gray-700'}`}>
                              <Star className="w-5 h-5" />
                            </div>
                          );
                        })()}
                        <div className="min-w-0">
                          <p className={`text-sm font-semibold truncate ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            {r.itemName || 'Recensione'}
                          </p>
                          <p className={`text-xs truncate ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            {(() => {
                              const n = (r.userName || '').toString().trim();
                              const e = (r.userEmail || '').toString().trim();
                              const lower = n.toLowerCase();
                              if (!n || lower === 'user' || lower === 'utente') return e || 'Utente';
                              return n;
                            })()}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3">
                        {renderSmallStars(r.rating)}
                        {r.comment ? (
                          <p className={`mt-2 whitespace-pre-wrap ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>{r.comment}</p>
                        ) : (
                          <p className={`mt-2 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Nessun commento.</p>
                        )}
                      </div>
                    </div>
                    <div className={`text-xs whitespace-nowrap ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                      {formatReviewDate(r.createdAt)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Contact Buttons */}
        <div data-contact-section className={`rounded-xl shadow-sm p-6 mb-6 ${isDark ? 'bg-gray-800 border border-gray-700' : 'bg-white'}`}>
          <h3 className={`font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>{(t.serviceProviderDashboard as any)?.contact || 'Contact'} {provider.firstName || provider.serviceName}</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {provider.phone && provider.showPhone && (
              <button
                onClick={() => handleContact('phone')}
                className="flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Phone className="w-5 h-5" />
                {(t.serviceProviderDashboard as any)?.call || 'Call'}
              </button>
            )}
            {provider.phone && provider.showWhatsApp && (
              <button
                onClick={() => handleContact('whatsapp')}
                className="flex items-center justify-center gap-2 px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                <MessageCircle className="w-5 h-5" />
                WhatsApp
              </button>
            )}
            {provider.email && provider.showEmail && (
              <button
                onClick={() => handleContact('email')}
                className="flex items-center justify-center gap-2 px-4 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
              >
                <Mail className="w-5 h-5" />
                Email
              </button>
            )}
            {provider.instagramUrl && provider.showInstagram && (
              <button
                onClick={() => window.open(provider.instagramUrl, '_blank')}
                className="flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg hover:from-purple-600 hover:to-pink-600 transition-colors"
              >
                <Instagram className="w-5 h-5" />
                Instagram
              </button>
            )}
            {provider.facebookUrl && provider.showFacebook && (
              <button
                onClick={() => window.open(provider.facebookUrl, '_blank')}
                className="flex items-center justify-center gap-2 px-4 py-3 bg-blue-700 text-white rounded-lg hover:bg-blue-800 transition-colors"
              >
                <Facebook className="w-5 h-5" />
                Facebook
              </button>
            )}
          </div>
        </div>


        {/* Contact via Ibiza Button - Fixed at bottom */}
        <div className={`fixed bottom-0 left-0 right-0 border-t p-4 shadow-lg z-40 ${isDark ? 'bg-gray-900 border-gray-700' : 'bg-white border-gray-200'}`}>
          <div className="max-w-4xl mx-auto flex items-center justify-between gap-4">
            <div>
              <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{(t.serviceProviderDashboard as any)?.contactVia || 'Contact via'}</p>
              <p className={`font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Ibiza at Your Service</p>
            </div>
            <button
              onClick={() => {
                if (!provider.isActive) {
                  setShowInactiveDialog(true);
                } else {
                  setIsCartOpen(true);
                }
              }}
              className={`flex items-center gap-2 px-6 py-3 rounded-xl transition-all font-medium shadow-lg ${
                provider.isActive 
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:from-blue-700 hover:to-indigo-700'
                  : 'bg-gray-400 text-white cursor-not-allowed'
              }`}
            >
              <Send className="w-5 h-5" />
              {(t.serviceProviderDashboard as any)?.requestService || 'Request Service'}
              {getServiceItemCount() > 0 && (
                <span className="ml-1 px-2 py-0.5 bg-white/20 rounded-full text-sm">
                  {getServiceItemCount()}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Service Cart Panel */}
      {isCartOpen && (
        <ServiceCartPanel onClose={() => setIsCartOpen(false)} />
      )}

      {/* Listing Detail Dialog with Media Gallery */}
      {selectedListing && (
        <div 
          className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4"
          onClick={() => {
            setSelectedListing(null);
            setCurrentMediaIndex(0);
            setIsVideoPlaying(false);
          }}
        >
          <div 
            className={`rounded-3xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden ${isDark ? 'bg-gray-900 border border-gray-700' : 'bg-white'}`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Media Gallery */}
            {(() => {
              const allMedia = [
                ...(selectedListing.images || []).map(url => ({ type: 'image' as const, url })),
                ...(selectedListing.videos || []).map(url => ({ type: 'video' as const, url })),
              ];
              const currentMedia = allMedia[currentMediaIndex];
              const hasMultipleMedia = allMedia.length > 1;

              return (
                <div className="relative bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-700">
                  {/* Close Button */}
                  <button
                    onClick={() => {
                      setSelectedListing(null);
                      setCurrentMediaIndex(0);
                      setIsVideoPlaying(false);
                    }}
                    className="absolute top-4 right-4 z-20 w-10 h-10 bg-black/30 backdrop-blur-sm rounded-full flex items-center justify-center text-white hover:bg-black/50 transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>

                  {/* Media Display */}
                  <div className="relative aspect-[4/3] overflow-hidden">
                    {allMedia.length > 0 ? (
                      <>
                        {currentMedia?.type === 'image' ? (
                          <img
                            src={currentMedia.url}
                            alt={selectedListing.title}
                            className="w-full h-full object-cover"
                          />
                        ) : currentMedia?.type === 'video' ? (
                          <div className="relative w-full h-full bg-black">
                            <video
                              src={currentMedia.url}
                              className="w-full h-full object-contain"
                              controls={isVideoPlaying}
                              onClick={(e) => {
                                const video = e.currentTarget;
                                if (video.paused) {
                                  video.play();
                                  setIsVideoPlaying(true);
                                } else {
                                  video.pause();
                                  setIsVideoPlaying(false);
                                }
                              }}
                              onEnded={() => setIsVideoPlaying(false)}
                            />
                            {!isVideoPlaying && (
                              <div 
                                className="absolute inset-0 flex items-center justify-center bg-black/20 cursor-pointer"
                                onClick={(e) => {
                                  const video = e.currentTarget.previousElementSibling as HTMLVideoElement;
                                  if (video) {
                                    video.play();
                                    setIsVideoPlaying(true);
                                  }
                                }}
                              >
                                <div className="w-16 h-16 bg-white/90 rounded-full flex items-center justify-center shadow-lg">
                                  <Play className="w-8 h-8 text-blue-600 ml-1" />
                                </div>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Wrench className="w-16 h-16 text-white/50" />
                          </div>
                        )}

                        {/* Navigation Arrows */}
                        {hasMultipleMedia && (
                          <>
                            <button
                              onClick={() => {
                                setCurrentMediaIndex((prev) => (prev === 0 ? allMedia.length - 1 : prev - 1));
                                setIsVideoPlaying(false);
                              }}
                              className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-black/30 backdrop-blur-sm rounded-full flex items-center justify-center text-white hover:bg-black/50 transition-colors"
                            >
                              <ChevronLeft className="w-6 h-6" />
                            </button>
                            <button
                              onClick={() => {
                                setCurrentMediaIndex((prev) => (prev === allMedia.length - 1 ? 0 : prev + 1));
                                setIsVideoPlaying(false);
                              }}
                              className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-black/30 backdrop-blur-sm rounded-full flex items-center justify-center text-white hover:bg-black/50 transition-colors"
                            >
                              <ChevronRight className="w-6 h-6" />
                            </button>
                          </>
                        )}

                        {/* Media Counter */}
                        {hasMultipleMedia && (
                          <div className="absolute top-4 left-4 px-3 py-1.5 bg-black/50 backdrop-blur-sm rounded-full text-white text-sm font-medium">
                            {currentMediaIndex + 1} / {allMedia.length}
                          </div>
                        )}

                        {/* Video Badge */}
                        {currentMedia?.type === 'video' && (
                          <div className="absolute bottom-4 left-4 px-3 py-1.5 bg-red-500/80 backdrop-blur-sm rounded-full text-white text-sm font-medium flex items-center gap-1">
                            🎬 Video
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Wrench className="w-16 h-16 text-white/50" />
                      </div>
                    )}
                  </div>

                  {/* Thumbnails */}
                  {allMedia.length > 1 && (
                    <div className="flex gap-2 p-3 overflow-x-auto bg-black/20">
                      {allMedia.map((media, idx) => (
                        <button
                          key={idx}
                          onClick={() => {
                            setCurrentMediaIndex(idx);
                            setIsVideoPlaying(false);
                          }}
                          className={`flex-shrink-0 w-14 h-14 rounded-lg overflow-hidden border-2 transition-all ${
                            idx === currentMediaIndex 
                              ? 'border-white scale-105' 
                              : 'border-transparent opacity-60 hover:opacity-100'
                          }`}
                        >
                          {media.type === 'image' ? (
                            <img src={media.url} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full bg-black/60 flex items-center justify-center">
                              <Play className="w-4 h-4 text-white" />
                            </div>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Content */}
            <div className="p-6 overflow-y-auto max-h-[40vh]">
              {/* Title and Price */}
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{selectedListing.title}</h2>
                  {provider && (
                    <p className={`flex items-center gap-1 mt-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                      <span className="text-sm">di</span>
                      <span className={`font-medium ${isDark ? 'text-amber-400' : 'text-blue-600'}`}>{provider.serviceName}</span>
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <div className={`text-2xl font-bold ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>
                    €{selectedListing.price}
                    {selectedListing.priceType === 'hourly' && <span className="text-base font-normal">/h</span>}
                  </div>
                  <div className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    {selectedListing.priceType === 'hourly' && 'all\'ora'}
                    {selectedListing.priceType === 'fixed' && 'prezzo fisso'}
                    {selectedListing.priceType === 'starting_from' && 'prezzo base'}
                  </div>
                </div>
              </div>

              {/* Description */}
              {selectedListing.description && (
                <div className="mb-6">
                  <h3 className={`font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>📝 Descrizione</h3>
                  <p className={`whitespace-pre-wrap ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>{selectedListing.description}</p>
                </div>
              )}

              {/* Add to Cart Button */}
              <button
                onClick={() => {
                  if (provider) {
                    handleAddToCart({
                      serviceId: selectedListing.id,
                      serviceName: provider.serviceName,
                      providerId: provider.id,
                      providerName: provider.serviceName,
                      title: selectedListing.title,
                      description: selectedListing.description,
                      price: selectedListing.price,
                      priceType: selectedListing.priceType,
                      hours: 1,
                      image: selectedListing.images[0],
                    });
                    setSelectedListing(null);
                  }
                }}
                className={`w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-medium transition-all shadow-lg ${
                  isDark
                    ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-gray-900 hover:from-amber-400 hover:to-amber-500'
                    : 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white hover:from-blue-600 hover:to-indigo-700'
                }`}
              >
                <ShoppingCart className="w-5 h-5" />
                {(t.serviceProviderDashboard as any)?.addToCart || 'Aggiungi al carrello'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Product Detail Modal */}
      {selectedProduct && provider && (() => {
        // Combine all media (images and videos)
        const allMedia = [
          ...(selectedProduct.images || []).map(url => ({ type: 'image' as const, url })),
          ...(selectedProduct.videos || []).map(url => ({ type: 'video' as const, url })),
        ];
        const currentMedia = allMedia[productMediaIndex];
        const hasMultipleMedia = allMedia.length > 1;

        return (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => {
            setSelectedProduct(null);
            setProductMediaIndex(0);
          }}>
            <div 
              className={`max-w-2xl w-full max-h-[90vh] overflow-y-auto rounded-2xl shadow-2xl ${
                isDark ? 'bg-gray-800' : 'bg-white'
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="relative">
                {/* Close Button */}
                <button
                  onClick={() => {
                    setSelectedProduct(null);
                    setProductMediaIndex(0);
                  }}
                  className="absolute top-4 right-4 z-20 w-10 h-10 bg-black/30 backdrop-blur-sm rounded-full flex items-center justify-center text-white hover:bg-black/50 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>

                {/* Product Media (Images/Videos) */}
                <div className="relative aspect-video bg-gradient-to-br from-amber-100 to-orange-100">
                  {allMedia.length > 0 ? (
                    <>
                      {currentMedia?.type === 'image' ? (
                        <img
                          src={currentMedia.url}
                          alt={selectedProduct.name}
                          className="w-full h-full object-cover"
                        />
                      ) : currentMedia?.type === 'video' ? (
                        <div className="relative w-full h-full bg-black">
                          <video
                            src={currentMedia.url}
                            className="w-full h-full object-contain"
                            controls
                          />
                        </div>
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <ShoppingCart className="w-16 h-16 text-amber-400" />
                        </div>
                      )}

                      {/* Navigation Arrows */}
                      {hasMultipleMedia && (
                        <>
                          <button
                            onClick={() => setProductMediaIndex((prev) => (prev === 0 ? allMedia.length - 1 : prev - 1))}
                            className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-black/30 backdrop-blur-sm rounded-full flex items-center justify-center text-white hover:bg-black/50 transition-colors"
                          >
                            <ChevronLeft className="w-6 h-6" />
                          </button>
                          <button
                            onClick={() => setProductMediaIndex((prev) => (prev === allMedia.length - 1 ? 0 : prev + 1))}
                            className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-black/30 backdrop-blur-sm rounded-full flex items-center justify-center text-white hover:bg-black/50 transition-colors"
                          >
                            <ChevronRight className="w-6 h-6" />
                          </button>
                        </>
                      )}

                      {/* Media Counter */}
                      {hasMultipleMedia && (
                        <div className="absolute top-4 left-4 px-3 py-1.5 bg-black/50 backdrop-blur-sm rounded-full text-white text-sm font-medium">
                          {productMediaIndex + 1} / {allMedia.length}
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <ShoppingCart className="w-16 h-16 text-amber-400" />
                    </div>
                  )}
                  
                  {/* Badges */}
                  <div className="absolute bottom-4 left-4 flex gap-2 flex-wrap">
                    <span className={`px-3 py-1.5 text-white text-sm rounded-full font-medium ${
                      selectedProduct.isForRent ? 'bg-purple-500/90' : 'bg-amber-500/90'
                    }`}>
                      {selectedProduct.isForRent ? '🏷️ Affitto' : '📦 Prodotto'}
                    </span>
                    {selectedProduct.isNew && (
                      <span className="px-3 py-1.5 bg-green-500 text-white text-sm rounded-full font-medium">
                        🆕 Nuovo
                      </span>
                    )}
                    {selectedProduct.isOffer && (
                      <span className="px-3 py-1.5 bg-red-500 text-white text-sm rounded-full font-medium">
                        🔥 Offerta
                      </span>
                    )}
                  </div>
                </div>

              {/* Product Details */}
              <div className="p-6">
                {/* Title and Category */}
                <div className="mb-4">
                  <div className="flex items-start justify-between gap-4 mb-2">
                    <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      {selectedProduct.name}
                    </h2>
                    {(() => {
                      const category = productCategories.find(c => c.id === selectedProduct.categoryId);
                      return category ? (
                        <span className={`px-3 py-1 text-sm rounded-full font-medium ${
                          isDark ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-700'
                        }`}>
                          {category.name}
                        </span>
                      ) : null;
                    })()}
                  </div>
                  
                  {/* Price */}
                  <div className="flex items-baseline gap-3">
                    {selectedProduct.isOffer && selectedProduct.originalPrice ? (
                      <>
                        <span className={`text-3xl font-bold ${isDark ? 'text-red-400' : 'text-red-600'}`}>
                          €{selectedProduct.price.toFixed(2)}
                        </span>
                        <span className={`text-xl line-through ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                          €{selectedProduct.originalPrice.toFixed(2)}
                        </span>
                        <span className="px-2 py-1 bg-red-500 text-white text-xs rounded-full font-medium">
                          RISPARMIA €{(selectedProduct.originalPrice - selectedProduct.price).toFixed(2)}
                        </span>
                      </>
                    ) : (
                      <span className={`text-3xl font-bold ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>
                        €{selectedProduct.price.toFixed(2)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Description */}
                {selectedProduct.description && (
                  <div className="mb-6">
                    <h3 className={`font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>📝 Descrizione</h3>
                    <p className={`whitespace-pre-wrap ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                      {selectedProduct.description}
                    </p>
                  </div>
                )}

                {/* Provider Info */}
                <div className={`mb-6 p-4 rounded-lg ${isDark ? 'bg-gray-700' : 'bg-gray-50'}`}>
                  <div className="flex items-center gap-3">
                    {provider.profilePhoto ? (
                      <img src={provider.profilePhoto} alt={provider.serviceName} className="w-12 h-12 rounded-lg object-cover" />
                    ) : (
                      <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center">
                        <Wrench className="w-6 h-6 text-blue-500" />
                      </div>
                    )}
                    <div>
                      <p className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{provider.serviceName}</p>
                      <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        ⭐ {provider.rating.toFixed(1)} • {provider.totalJobs} lavori
                      </p>
                    </div>
                  </div>
                </div>

                {/* Add to Cart Button */}
                <button
                  onClick={() => {
                    handleAddToCart({
                      serviceId: `product_${selectedProduct.id}`,
                      serviceName: provider.serviceName,
                      providerId: provider.id,
                      providerName: provider.serviceName,
                      title: selectedProduct.name,
                      description: selectedProduct.description,
                      price: selectedProduct.price,
                      priceType: 'fixed',
                      hours: 1,
                      image: selectedProduct.image,
                    });
                    setSelectedProduct(null);
                  }}
                  className={`w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-medium transition-all shadow-lg ${
                    isDark
                      ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-gray-900 hover:from-amber-400 hover:to-amber-500'
                      : 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white hover:from-blue-600 hover:to-indigo-700'
                  }`}
                >
                  <ShoppingCart className="w-5 h-5" />
                  {(t.serviceProviderDashboard as any)?.addToCart || 'Aggiungi al carrello'}
                </button>
              </div>
            </div>
          </div>
        </div>
        );
      })()}

      {/* Inactive Service Dialog */}
      {showInactiveDialog && (
        <div 
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={() => setShowInactiveDialog(false)}
        >
          <div 
            className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <X className="w-8 h-8 text-red-500" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">
              {(t.serviceProviderDashboard as any)?.serviceUnavailable || 'Service Unavailable'}
            </h3>
            <p className="text-gray-600 mb-6">
              {(t.serviceProviderDashboard as any)?.serviceUnavailableMessage || 'This service is not currently available'}
            </p>
            <button
              onClick={() => setShowInactiveDialog(false)}
              className="w-full px-4 py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition-colors"
            >
              {(t.serviceProviderDashboard as any)?.ok || 'OK'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
