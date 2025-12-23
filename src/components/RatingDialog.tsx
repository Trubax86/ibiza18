import { useEffect, useState } from 'react';
import { X, Star, Truck, Store, Gift } from 'lucide-react';
import { getApp } from 'firebase/app';
import { getFirestore, doc, updateDoc, addDoc, collection, getDoc, getDocs, query, where } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { useTheme } from '../context/ThemeContext';

interface RatingDialogProps {
  isOpen: boolean;
  onClose: () => void;
  orderId: string;
  restaurantId: string;
  restaurantName: string;
  riderId?: string;
  riderName?: string;
  riderPhoto?: string;
  targetType?: 'restaurant' | 'service_provider';
  orderCollection?: 'orders' | 'serviceRequests';
  reviewedItem?: {
    id: string;
    name: string;
    image?: string;
    type?: 'product' | 'service';
  };
}

const RIDER_5_STAR_BONUS = 0.50; // €0.50 bonus per ogni 5 stelle

export default function RatingDialog({
  isOpen,
  onClose,
  orderId,
  restaurantId,
  restaurantName,
  riderId,
  riderName,
  riderPhoto,
  targetType = 'restaurant',
  orderCollection = 'orders',
  reviewedItem,
}: RatingDialogProps) {
  const { isDark } = useTheme();
  const [step, setStep] = useState<'restaurant' | 'rider' | 'done'>('restaurant');
  const [restaurantRating, setRestaurantRating] = useState(0);
  const [riderRating, setRiderRating] = useState(0);
  const [restaurantComment, setRestaurantComment] = useState('');
  const [riderComment, setRiderComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [confirming, setConfirming] = useState<'restaurant' | 'rider' | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  if (!isOpen) return null;

  useEffect(() => {
    const checkAlreadyRated = async () => {
      try {
        const app = getApp();
        const db = getFirestore(app);
        const auth = getAuth(app);
        const currentUid = auth.currentUser?.uid;
        if (!currentUid) return;

        const existing = await getDocs(
          query(
            collection(db, 'ratings'),
            where('orderId', '==', orderId),
            where('userId', '==', currentUid),
            where('type', '==', targetType)
          )
        );

        if (!existing.empty) {
          setStep('done');
        }
      } catch (e) {
        console.warn('Error checking existing rating:', e);
      }
    };

    checkAlreadyRated();
  }, [orderId, targetType]);

  const handleSubmitRestaurantRating = async () => {
    if (restaurantRating === 0) return;
    
    setLoading(true);
    setSubmitError(null);
    try {
      const app = getApp();
      const db = getFirestore(app);
      const auth = getAuth(app);

      const currentUid = auth.currentUser?.uid;
      let currentUserName = auth.currentUser?.displayName || auth.currentUser?.email || null;
      const currentUserEmail = auth.currentUser?.email || null;
      if (!currentUid) return;

      try {
        const userDoc = await getDoc(doc(db, 'users', currentUid));
        const userData = userDoc.data();
        const profileName = `${userData?.firstName || ''} ${userData?.lastName || ''}`.trim();
        if (profileName) currentUserName = profileName;
      } catch {
      }

      const providerThumbFallback = async (): Promise<string | null> => {
        try {
          const targetRef = doc(db, targetType === 'service_provider' ? 'serviceProviders' : 'restaurants', restaurantId);
          const targetDoc = await getDoc(targetRef);
          const targetData = targetDoc.data();
          return (
            targetData?.cardImage ||
            targetData?.profilePhoto ||
            targetData?.heroImage ||
            targetData?.logo ||
            targetData?.image ||
            null
          );
        } catch {
          return null;
        }
      };

      const resolveReviewedItemImage = async (): Promise<string | null> => {
        const fromProp = reviewedItem?.image;
        if (fromProp) return fromProp;

        if (targetType === 'service_provider' && reviewedItem?.id) {
          try {
            // Products bought from service providers are stored as product_<id>
            if (reviewedItem.id.startsWith('product_')) {
              const productId = reviewedItem.id.replace(/^product_/, '');
              const productRef = doc(db, 'serviceProviders', restaurantId, 'products', productId);
              const productDoc = await getDoc(productRef);
              const data: any = productDoc.data();
              const img = data?.image || (Array.isArray(data?.images) ? data.images[0] : null);
              if (img) return img;
            } else {
              // Service listings are in the global serviceListings collection
              const listingRef = doc(db, 'serviceListings', reviewedItem.id);
              const listingDoc = await getDoc(listingRef);
              const data: any = listingDoc.data();
              const img = Array.isArray(data?.images) ? data.images[0] : null;
              if (img) return img;
            }
          } catch {
          }
        }

        return await providerThumbFallback();
      };

      const resolvedItemImage = await resolveReviewedItemImage();

      const existing = await getDocs(
        query(
          collection(db, 'ratings'),
          where('orderId', '==', orderId),
          where('userId', '==', currentUid),
          where('type', '==', targetType)
        )
      );
      if (!existing.empty) {
        setStep('done');
        return;
      }

      // Salva rating ristorante
      console.log('[RatingDialog] Creating rating doc...');
      await addDoc(collection(db, 'ratings'), {
        type: targetType,
        targetId: restaurantId,
        targetName: restaurantName,
        orderId,
        userId: currentUid,
        userName: currentUserName,
        userEmail: currentUserEmail,
        rating: restaurantRating,
        comment: restaurantComment,
        itemId: reviewedItem?.id || null,
        itemName: reviewedItem?.name || null,
        itemImage: resolvedItemImage,
        itemType: reviewedItem?.type || null,
        createdAt: new Date().toISOString(),
      });

      // Aggiorna media rating ristorante
      const restaurantRef = doc(db, targetType === 'service_provider' ? 'serviceProviders' : 'restaurants', restaurantId);
      try {
        console.log('[RatingDialog] Updating aggregate rating...');
        const restaurantDoc = await getDoc(restaurantRef);
        const currentData = restaurantDoc.data();
        const currentRating = currentData?.rating || 0;
        const prevTotalReviews = typeof currentData?.totalReviews === 'number' ? currentData.totalReviews : 0;
        const prevTotalJobs = typeof currentData?.totalJobs === 'number' ? currentData.totalJobs : 0;
        const baseCount = Math.max(prevTotalReviews, prevTotalJobs);
        const newCount = baseCount + 1;
        const newRating = ((currentRating * baseCount) + restaurantRating) / newCount;

        const aggregateUpdate: any = {
          rating: Math.round(newRating * 10) / 10,
          totalReviews: newCount,
          lastRatingOrderId: orderId,
          lastRatingUserId: currentUid,
          lastRatingCreatedAt: new Date().toISOString(),
        };
        if (targetType === 'service_provider') {
          aggregateUpdate.totalJobs = newCount;
        }

        await updateDoc(restaurantRef, aggregateUpdate);
      } catch (error) {
        console.warn('[RatingDialog] Aggregate rating update failed:', error);
      }

      // Se c'è un rider, passa al prossimo step
      if (targetType === 'restaurant' && riderId) {
        setStep('rider');
      } else {
        // Marca ordine come valutato
        try {
          console.log('[RatingDialog] Marking order as rated...');
          await updateDoc(doc(db, orderCollection, orderId), {
            rated: true,
            ratedAt: new Date().toISOString(),
          });
        } catch (error) {
          console.warn('[RatingDialog] Order rated flag update failed:', error);
        }
        setStep('done');
      }
    } catch (error) {
      setSubmitError('Permessi insufficienti o errore di rete. Riprova tra qualche secondo.');
      console.error('Error submitting restaurant rating:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitRiderRating = async () => {
    if (riderRating === 0 || !riderId) return;
    
    setLoading(true);
    setSubmitError(null);
    try {
      const app = getApp();
      const db = getFirestore(app);
      const auth = getAuth(app);

      const currentUid = auth.currentUser?.uid;
      let currentUserName = auth.currentUser?.displayName || auth.currentUser?.email || null;
      const currentUserEmail = auth.currentUser?.email || null;
      if (!currentUid) return;

      try {
        const userDoc = await getDoc(doc(db, 'users', currentUid));
        const userData = userDoc.data();
        const profileName = `${userData?.firstName || ''} ${userData?.lastName || ''}`.trim();
        if (profileName) currentUserName = profileName;
      } catch {
      }

      const resolvedItemImage = reviewedItem?.image || null;

      // Salva rating rider
      console.log('[RatingDialog] Creating rider rating doc...');
      await addDoc(collection(db, 'ratings'), {
        type: 'rider',
        targetId: riderId,
        targetName: riderName,
        orderId,
        userId: currentUid,
        userName: currentUserName,
        userEmail: currentUserEmail,
        rating: riderRating,
        comment: riderComment,
        itemId: reviewedItem?.id || null,
        itemName: reviewedItem?.name || null,
        itemImage: resolvedItemImage,
        itemType: reviewedItem?.type || null,
        createdAt: new Date().toISOString(),
      });

      // Aggiorna media rating rider
      const riderRef = doc(db, 'riders', riderId);
      const riderDoc = await getDoc(riderRef);
      
      if (riderDoc.exists()) {
        const currentData = riderDoc.data();
        const currentRating = currentData?.rating || 0;
        const totalReviews = currentData?.totalReviews || 0;
        const newTotalReviews = totalReviews + 1;
        const newRating = ((currentRating * totalReviews) + riderRating) / newTotalReviews;

        try {
          console.log('[RatingDialog] Updating rider aggregate rating...');
          await updateDoc(riderRef, {
            rating: Math.round(newRating * 10) / 10,
            totalReviews: newTotalReviews,
            lastRatingOrderId: orderId,
            lastRatingUserId: currentUid,
            lastRatingCreatedAt: new Date().toISOString(),
          });
        } catch (error) {
          console.warn('[RatingDialog] Rider aggregate update failed:', error);
        }
      }

      // Marca ordine come valutato
      try {
        console.log('[RatingDialog] Marking order as rated (with ratings)...');
        await updateDoc(doc(db, orderCollection, orderId), {
          rated: true,
          ratedAt: new Date().toISOString(),
          restaurantRating,
          riderRating,
        });
      } catch (error) {
        console.warn('[RatingDialog] Order rated flag update failed:', error);
      }

      setStep('done');
    } catch (error) {
      setSubmitError('Permessi insufficienti o errore di rete. Riprova tra qualche secondo.');
      console.error('Error submitting rider rating:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setStep('restaurant');
    setRestaurantRating(0);
    setRiderRating(0);
    setRestaurantComment('');
    setRiderComment('');
    setConfirming(null);
    setSubmitError(null);
    onClose();
  };

  const renderStars = (rating: number, setRating: (r: number) => void) => (
    <div className="flex gap-2 justify-center my-4">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          onClick={() => setRating(star)}
          className={`p-1 transition-transform hover:scale-110 ${isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-100'} rounded-full`}
        >
          <Star
            className={`w-10 h-10 ${
              rating >= star
                ? 'fill-yellow-400 text-yellow-400'
                : (isDark ? 'text-gray-500' : 'text-gray-300')
            }`}
          />
        </button>
      ))}
    </div>
  );

  const renderRestaurantStep = () => (
    <div className="text-center">
      <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${isDark ? 'bg-amber-500/20' : 'bg-orange-100'}`}>
        {targetType === 'service_provider' ? <Truck className={`w-8 h-8 ${isDark ? 'text-amber-400' : 'text-orange-600'}`} /> : <Store className={`w-8 h-8 ${isDark ? 'text-amber-400' : 'text-orange-600'}`} />}
      </div>
      <h3 className={`text-xl font-bold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>{targetType === 'service_provider' ? 'Come ti è sembrato il servizio?' : 'Come ti è sembrato il cibo?'}</h3>
      <p className={`${isDark ? 'text-gray-400' : 'text-gray-600'} mb-4`}>{restaurantName}</p>
      
      {renderStars(restaurantRating, setRestaurantRating)}
      
      <textarea
        className={`w-full border rounded-lg p-3 mb-4 resize-none ${isDark ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400' : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400'}`}
        placeholder="Lascia un commento (opzionale)"
        value={restaurantComment}
        onChange={(e) => setRestaurantComment(e.target.value)}
        rows={3}
      />
      
      <button
        onClick={() => setConfirming('restaurant')}
        disabled={restaurantRating === 0 || loading}
        className={`w-full py-3 rounded-lg font-bold transition-colors ${
          restaurantRating === 0
            ? (isDark ? 'bg-gray-700 text-gray-500 cursor-not-allowed' : 'bg-gray-300 text-gray-500 cursor-not-allowed')
            : (isDark ? 'bg-amber-500 text-gray-900 hover:bg-amber-400' : 'bg-orange-500 text-white hover:bg-orange-600')
        }`}
      >
        {loading ? 'Invio...' : riderId ? 'Avanti →' : 'Invia Valutazione'}
      </button>

      {submitError && (
        <p className={`mt-3 text-sm ${isDark ? 'text-red-300' : 'text-red-600'}`}>{submitError}</p>
      )}
    </div>
  );

  const renderRiderStep = () => (
    <div className="text-center">
      {riderPhoto ? (
        <img
          src={riderPhoto}
          alt={riderName}
          className="w-20 h-20 rounded-full mx-auto mb-4 object-cover"
        />
      ) : (
        <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${isDark ? 'bg-blue-500/20' : 'bg-blue-100'}`}>
          <Truck className={`w-8 h-8 ${isDark ? 'text-blue-300' : 'text-blue-600'}`} />
        </div>
      )}
      <h3 className={`text-xl font-bold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>Come ti è sembrato il rider?</h3>
      <p className={`${isDark ? 'text-gray-400' : 'text-gray-600'} mb-4`}>{riderName || 'Rider'}</p>
      
      {renderStars(riderRating, setRiderRating)}
      
      <div className={`rounded-lg p-3 mb-4 flex items-center gap-2 border ${isDark ? 'bg-yellow-500/10 border-yellow-500/30' : 'bg-yellow-50 border-yellow-200'}`}>
        <Gift className={`w-5 h-5 flex-shrink-0 ${isDark ? 'text-yellow-400' : 'text-yellow-600'}`} />
        <p className={`text-sm ${isDark ? 'text-yellow-200' : 'text-yellow-700'}`}>
          Se dai 5 stelle, il rider riceverà un bonus di €{RIDER_5_STAR_BONUS.toFixed(2)}!
        </p>
      </div>
      
      <textarea
        className={`w-full border rounded-lg p-3 mb-4 resize-none ${isDark ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400' : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400'}`}
        placeholder="Lascia un commento (opzionale)"
        value={riderComment}
        onChange={(e) => setRiderComment(e.target.value)}
        rows={3}
      />
      
      <button
        onClick={() => setConfirming('rider')}
        disabled={riderRating === 0 || loading}
        className={`w-full py-3 rounded-lg font-bold transition-colors ${
          riderRating === 0
            ? (isDark ? 'bg-gray-700 text-gray-500 cursor-not-allowed' : 'bg-gray-300 text-gray-500 cursor-not-allowed')
            : (isDark ? 'bg-blue-600 text-white hover:bg-blue-500' : 'bg-blue-500 text-white hover:bg-blue-600')
        }`}
      >
        {loading ? 'Invio...' : 'Invia Valutazione'}
      </button>

      {submitError && (
        <p className={`mt-3 text-sm ${isDark ? 'text-red-300' : 'text-red-600'}`}>{submitError}</p>
      )}
    </div>
  );

  const renderDoneStep = () => (
    <div className="text-center py-6">
      <div className="text-6xl mb-4">🎉</div>
      <h3 className={`text-2xl font-bold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>Grazie per la tua valutazione!</h3>
      <p className={`${isDark ? 'text-gray-400' : 'text-gray-600'} mb-6`}>
        Il tuo feedback ci aiuta a migliorare il servizio.
      </p>
      
      <button
        onClick={handleClose}
        className={`px-8 py-3 rounded-lg font-bold transition-colors ${isDark ? 'bg-green-600 text-white hover:bg-green-500' : 'bg-green-500 text-white hover:bg-green-600'}`}
      >
        Chiudi
      </button>
    </div>
  );

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className={`relative rounded-2xl max-w-md w-full shadow-2xl overflow-hidden ${isDark ? 'bg-gray-800 border border-gray-700' : 'bg-white'}`}>
        {/* Header */}
        <div className={`flex items-center justify-between p-4 border-b ${isDark ? 'border-gray-700' : ''}`}>
          <h2 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>⭐ Valuta il tuo ordine</h2>
          <button
            onClick={handleClose}
            className={`p-2 rounded-full transition-colors ${isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-100'}`}
          >
            <X className={`w-5 h-5 ${isDark ? 'text-gray-300' : 'text-gray-500'}`} />
          </button>
        </div>
        
        {/* Progress indicator */}
        {step !== 'done' && riderId && targetType === 'restaurant' && (
          <div className="flex items-center justify-center gap-2 py-4">
            <div className={`w-3 h-3 rounded-full ${step === 'restaurant' ? (isDark ? 'bg-amber-500' : 'bg-orange-500') : (isDark ? 'bg-gray-600' : 'bg-gray-300')}`} />
            <div className={`w-8 h-0.5 ${isDark ? 'bg-gray-600' : 'bg-gray-300'}`} />
            <div className={`w-3 h-3 rounded-full ${step === 'rider' ? (isDark ? 'bg-blue-500' : 'bg-blue-500') : (isDark ? 'bg-gray-600' : 'bg-gray-300')}`} />
          </div>
        )}
        
        {/* Content */}
        <div className="p-6">
          {step === 'restaurant' && renderRestaurantStep()}
          {step === 'rider' && renderRiderStep()}
          {step === 'done' && renderDoneStep()}
        </div>

        {confirming && (
          <div className="absolute inset-0 bg-black/60 flex items-center justify-center p-4">
            <div className={`w-full max-w-sm rounded-2xl shadow-2xl p-6 ${isDark ? 'bg-gray-800 border border-gray-700' : 'bg-white'}`}>
              <h3 className={`text-lg font-bold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>Confermi l'invio?</h3>
              <p className={`text-sm mb-4 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                Questa azione non può essere annullata.
              </p>

              {reviewedItem?.name && (
                <div className={`flex items-center gap-3 p-3 rounded-lg mb-4 ${isDark ? 'bg-gray-700' : 'bg-gray-50'}`}>
                  {reviewedItem.image ? (
                    <img src={reviewedItem.image} alt={reviewedItem.name} className="w-10 h-10 rounded-lg object-cover" />
                  ) : (
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${isDark ? 'bg-gray-600 text-gray-200' : 'bg-gray-200 text-gray-700'}`}>
                      <Star className="w-5 h-5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className={`text-sm font-semibold truncate ${isDark ? 'text-white' : 'text-gray-900'}`}>{reviewedItem.name}</p>
                    <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{reviewedItem.type === 'service' ? 'Servizio' : reviewedItem.type === 'product' ? 'Prodotto' : ''}</p>
                  </div>
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={() => setConfirming(null)}
                  className={`flex-1 px-4 py-3 rounded-lg font-medium transition-colors ${isDark ? 'bg-gray-700 text-gray-200 hover:bg-gray-600' : 'bg-gray-200 text-gray-800 hover:bg-gray-300'}`}
                >
                  Annulla
                </button>
                <button
                  onClick={async () => {
                    const mode = confirming;
                    setConfirming(null);
                    if (mode === 'restaurant') await handleSubmitRestaurantRating();
                    if (mode === 'rider') await handleSubmitRiderRating();
                  }}
                  className={`flex-1 px-4 py-3 rounded-lg font-bold transition-colors ${
                    confirming === 'rider'
                      ? (isDark ? 'bg-blue-600 text-white hover:bg-blue-500' : 'bg-blue-500 text-white hover:bg-blue-600')
                      : (isDark ? 'bg-amber-500 text-gray-900 hover:bg-amber-400' : 'bg-orange-500 text-white hover:bg-orange-600')
                  }`}
                >
                  Conferma
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
