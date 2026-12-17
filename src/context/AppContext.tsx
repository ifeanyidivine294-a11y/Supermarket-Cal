import React, { createContext, useContext, useEffect, useState, useMemo, useRef } from 'react';
import {
  auth,
  db,
  googleProvider,
  browserPopupRedirectResolver,
  signInWithPopup,
  getRedirectResult,
  fbSignOut,
  onAuthStateChanged,
  FirebaseUser,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  onSnapshot,
  query,
  where,
  orderBy,
  limit,
  runTransaction,
  writeBatch,
  handleFirestoreError,
  OperationType,
  testConnection,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
  fetchSignInMethodsForEmail,
} from '../firebase';
import {
  UserProfile,
  Product,
  CartItem,
  PricingMode,
  Sale,
  ProductSize,
  ProductColour,
  StoreSettings,
  DisplaySettings,
  OfficeRole,
  InventoryMovement,
} from '../types';
import { SAMPLE_PRODUCTS } from '../data/sampleProducts';
import confetti from 'canvas-confetti';

const ADMIN_EMAIL = 'chukwudebeifeanyi6@gmail.com';

interface AppContextType {
  // Auth & Roles
  user: FirebaseUser | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  isAuthLoading: boolean;
  isAuthSubmitting: boolean;
  authError: string | null;
  authErrorCode: string | null;
  clearAuthError: () => void;
  needsProfileCompletion: boolean;
  activePortal: 'sales' | 'admin' | 'settings' | 'history' | 'backup';
  setActivePortal: (portal: 'sales' | 'admin' | 'settings' | 'history' | 'backup') => void;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (fullName: string, email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  loginAsDemoUser: (role: 'admin' | 'salesperson') => void;
  logout: () => Promise<void>;
  saveUserProfile: (data: { fullName: string; officeRole: OfficeRole | string; phone?: string; photoURL?: string }) => Promise<void>;

  // Staff Management (Admin only)
  staffUsers: UserProfile[];
  toggleStaffActiveStatus: (uid: string, currentActive: boolean) => Promise<void>;

  // Products
  products: Product[];
  isProductsLoading: boolean;
  pricingMode: PricingMode;
  setPricingMode: (mode: PricingMode) => void;
  addProduct: (product: Omit<Product, 'productId' | 'createdAt' | 'updatedAt'>) => Promise<string>;
  updateProduct: (productId: string, data: Partial<Product>) => Promise<void>;
  deleteProduct: (productId: string) => Promise<void>;
  resetToSampleInventory: () => Promise<void>;

  // Cart & POS Calculator
  cart: CartItem[];
  addToCart: (product: Product, size?: ProductSize, colour?: ProductColour, quantity?: number) => void;
  updateCartQuantity: (cartItemId: string, newQty: number) => void;
  removeFromCart: (cartItemId: string) => void;
  clearCart: () => void;
  discountType: 'fixed' | 'percentage' | 'none';
  setDiscountType: (type: 'fixed' | 'percentage' | 'none') => void;
  discountValue: number;
  setDiscountValue: (val: number) => void;
  amountPaid: number;
  setAmountPaid: (val: number) => void;

  // Totals & Math
  subtotal: number;
  discountAmount: number;
  grandTotal: number;
  change: number;
  isPaymentValid: boolean;

  // Checkout
  isCheckingOut: boolean;
  checkoutError: string | null;
  lastSale: Sale | null;
  completeSale: () => Promise<Sale>;

  // Sales Monitoring (for Admin) & History (for Salesperson)
  sales: Sale[];
  isSalesLoading: boolean;
  inventoryMovements: InventoryMovement[];

  // Settings & Display
  storeSettings: StoreSettings;
  updateStoreSettings: (settings: Partial<StoreSettings>) => Promise<void>;
  displaySettings: DisplaySettings;
  updateDisplaySettings: (settings: Partial<DisplaySettings>) => Promise<void>;
  restoreDefaultDisplaySettings: () => Promise<void>;

  // Offline / Connectivity
  isOnline: boolean;
}

const AppContext = createContext<AppContextType | null>(null);

const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: 'Trusted SupermarketCal',
  storeAddress: 'Asaba, Delta State, Nigeria',
  currency: '₦',
  defaultTheme: 'navy-green',
  lowStockThreshold: 10,
  discountPermissions: {
    allowSalespersonDiscounts: true,
    maxDiscountPercentage: 25,
    maxFixedDiscount: 10000,
  },
};

const DEFAULT_DISPLAY_SETTINGS: DisplaySettings = {
  bgColor: '#F1F5FC',
  colorTheme: 'navy',
  appearance: 'light',
  density: 'comfortable',
};

function formatFirebaseAuthError(err: any): string {
  const code = err?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email address or password. Please check your credentials and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Please sign in or use "Continue with Google" if you originally registered with Google.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/popup-closed-by-user':
      return 'Google Sign-In was closed before finishing. Please try again.';
    case 'auth/cancelled-popup-request':
      return 'Another sign-in popup was already open. Please try again.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the sign-in popup. Allow popups or open the app in a new tab to sign in.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized for Google Sign-In in Firebase Console -> Authentication -> Settings -> Authorized domains.';
    case 'auth/web-storage-unsupported':
      return 'Third-party storage/cookies are disabled in this browser view. Please enable cookies or open the app in a new tab.';
    case 'auth/internal-error':
      return 'Google Sign-In could not initialize in this browser view (often caused by blocked third-party cookies, an adblocker on apis.google.com, or an embedded preview iframe). Try opening the app in a new tab or enabling cookies.';
    case 'auth/account-exists-with-different-credential':
      return 'This email is already linked with another sign-in method (such as Google). Please sign in using your original provider.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is currently turned off in Firebase Console (Authentication -> Sign-in method -> Email/Password).';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please wait a few minutes or reset your password.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your internet connection.';
    default:
      return err?.message || 'Authentication failed. Please try again.';
  }
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(true);
  const [isAuthSubmitting, setIsAuthSubmitting] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authErrorCode, setAuthErrorCode] = useState<string | null>(null);
  const [demoRole, setDemoRole] = useState<'admin' | 'salesperson' | null>(null);

  const [activePortal, setActivePortal] = useState<'sales' | 'admin' | 'settings' | 'history' | 'backup'>('sales');
  const initialPortalSetRef = useRef<string | null>(null);

  const [products, setProducts] = useState<Product[]>([]);
  const [isProductsLoading, setIsProductsLoading] = useState<boolean>(true);

  const [staffUsers, setStaffUsers] = useState<UserProfile[]>([]);
  const [inventoryMovements, setInventoryMovements] = useState<InventoryMovement[]>([]);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [pricingMode, setPricingModeState] = useState<PricingMode>('retail');
  const [discountType, setDiscountType] = useState<'fixed' | 'percentage' | 'none'>('none');
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [amountPaid, setAmountPaid] = useState<number>(0);

  const [isCheckingOut, setIsCheckingOut] = useState<boolean>(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [lastSale, setLastSale] = useState<Sale | null>(null);

  const [sales, setSales] = useState<Sale[]>([]);
  const [isSalesLoading, setIsSalesLoading] = useState<boolean>(true);

  const [storeSettings, setStoreSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [displaySettings, setDisplaySettings] = useState<DisplaySettings>(DEFAULT_DISPLAY_SETTINGS);
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);

  const clearAuthError = () => {
    setAuthError(null);
    setAuthErrorCode(null);
  };

  // Monitor online status
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Check backend connection & redirect result on boot
  useEffect(() => {
    testConnection();
    getRedirectResult(auth).catch(() => null);
  }, []);

  const demoRoleRef = useRef(demoRole);
  demoRoleRef.current = demoRole;

  // Listen to Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        setDemoRole(null);
        await loadOrCreateUserProfile(currentUser);
      } else if (!demoRoleRef.current) {
        setProfile(null);
        initialPortalSetRef.current = null;
        setIsAuthLoading(false);
      }
    });
    return () => unsubscribe();
  }, []);

  // Load or initialize user profile in Firestore
  const loadOrCreateUserProfile = async (fbUser: FirebaseUser, explicitFullName?: string) => {
    try {
      const isUserAdmin =
        fbUser.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase() && fbUser.emailVerified;
      const userDocRef = doc(db, 'users', fbUser.uid);
      const userSnap = await getDoc(userDocRef);

      if (userSnap.exists()) {
        const data = userSnap.data() as UserProfile;
        if (isUserAdmin && data.accountType !== 'admin') {
          await updateDoc(userDocRef, { accountType: 'admin' });
          data.accountType = 'admin';
        }
        setProfile(data);
        if (data.displaySettings) {
          setDisplaySettings(data.displaySettings);
        }
        if (initialPortalSetRef.current !== fbUser.uid) {
          initialPortalSetRef.current = fbUser.uid;
          setActivePortal(isUserAdmin || data.accountType === 'admin' ? 'admin' : 'sales');
        }
      } else {
        const newProfile: UserProfile = {
          uid: fbUser.uid,
          fullName: explicitFullName || fbUser.displayName || 'Staff Member',
          email: fbUser.email || '',
          officeRole: isUserAdmin ? 'Supermarket Owner & Administrator' : '',
          phone: fbUser.phoneNumber || '',
          photoURL: fbUser.photoURL || '',
          accountType: isUserAdmin ? 'admin' : 'salesperson',
          active: true,
          displaySettings: DEFAULT_DISPLAY_SETTINGS,
          createdAt: new Date().toISOString(),
        };

        await setDoc(userDocRef, newProfile);
        setProfile(newProfile);
        if (initialPortalSetRef.current !== fbUser.uid) {
          initialPortalSetRef.current = fbUser.uid;
          setActivePortal(isUserAdmin ? 'admin' : 'sales');
        }
      }

      if (isUserAdmin) {
        try {
          await setDoc(doc(db, 'admins', fbUser.uid), {
            uid: fbUser.uid,
            email: fbUser.email,
            assignedAt: new Date().toISOString(),
          });
        } catch {
          // ignore if already exists
        }
      }
    } catch (err: any) {
      console.error('Error fetching user profile:', err);
      const code = err?.code || '';
      const msg = err?.message || '';
      if (code === 'unavailable' || msg.includes('offline') || msg.includes('reach Cloud Firestore')) {
        setAuthError('Unable to reach Cloud Firestore right now. Please check your internet connection and try signing in again.');
      } else {
        setAuthError(err?.message || 'Failed to load your staff profile from the database.');
      }
    } finally {
      setIsAuthLoading(false);
    }
  };

  // Real-time listener on own profile to immediately reflect admin activation/deactivation
  useEffect(() => {
    if (!user) return;
    const unsub = onSnapshot(
      doc(db, 'users', user.uid),
      (snap) => {
        if (snap.exists()) {
          const updated = snap.data() as UserProfile;
          setProfile(updated);
          if (updated.displaySettings) {
            setDisplaySettings(updated.displaySettings);
          }
        }
      },
      () => {
        // Ignore silent read listener errors
      }
    );
    return () => unsub();
  }, [user?.uid]);

  // Demo user mode for offline/sandbox quick evaluation
  const loginAsDemoUser = (role: 'admin' | 'salesperson') => {
    setAuthError(null);
    setDemoRole(role);
    if (role === 'admin') {
      const adminProfile: UserProfile = {
        uid: 'demo_admin_uid_ifeanyi',
        fullName: 'Ifeanyi Chukwudebe (Owner)',
        email: ADMIN_EMAIL,
        officeRole: 'Supermarket Owner & Administrator',
        accountType: 'admin',
        active: true,
        displaySettings: DEFAULT_DISPLAY_SETTINGS,
        createdAt: new Date().toISOString(),
      };
      setProfile(adminProfile);
      setActivePortal('admin');
    } else {
      const staffProfile: UserProfile = {
        uid: 'demo_staff_uid_adaeze',
        fullName: 'Adaeze Okafor',
        email: 'adaeze.staff@trustedsupermarketcal.com',
        officeRole: 'Cashier',
        accountType: 'salesperson',
        active: true,
        displaySettings: DEFAULT_DISPLAY_SETTINGS,
        createdAt: new Date().toISOString(),
      };
      setProfile(staffProfile);
      setActivePortal('sales');
    }
    setIsAuthLoading(false);
  };

  const loginWithGoogle = async () => {
    clearAuthError();
    setIsAuthSubmitting(true);
    try {
      await signInWithPopup(auth, googleProvider, browserPopupRedirectResolver);
    } catch (err: any) {
      console.error('Google Login error:', err);
      setAuthErrorCode(err?.code || null);
      setAuthError(formatFirebaseAuthError(err));
    } finally {
      setIsAuthSubmitting(false);
    }
  };

  const loginWithEmail = async (email: string, password: string) => {
    clearAuthError();
    setIsAuthSubmitting(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err: any) {
      console.error('Email Login error:', err);
      if (err?.code === 'auth/invalid-credential' || err?.code === 'auth/user-not-found') {
        try {
          const methods = await fetchSignInMethodsForEmail(auth, email.trim());
          if (methods.includes('google.com') && !methods.includes('password')) {
            setAuthErrorCode('auth/account-exists-with-different-credential');
            setAuthError('This email is registered with Google Sign-In. Please click "Continue with Google" to access your account.');
            return;
          }
        } catch {
          // Email enumeration protection may block fetchSignInMethodsForEmail
        }
      }
      setAuthErrorCode(err?.code || null);
      setAuthError(formatFirebaseAuthError(err));
      throw err;
    } finally {
      setIsAuthSubmitting(false);
    }
  };

  const registerWithEmail = async (fullName: string, email: string, password: string) => {
    clearAuthError();
    setIsAuthSubmitting(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (cred.user) {
        await updateProfile(cred.user, { displayName: fullName.trim() });
        await loadOrCreateUserProfile(cred.user, fullName.trim());
      }
    } catch (err: any) {
      console.error('Registration error:', err);
      setAuthErrorCode(err?.code || null);
      setAuthError(formatFirebaseAuthError(err));
      throw err;
    } finally {
      setIsAuthSubmitting(false);
    }
  };

  const resetPassword = async (email: string) => {
    clearAuthError();
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (err: any) {
      console.error('Password reset error:', err);
      const msg = formatFirebaseAuthError(err);
      setAuthErrorCode(err?.code || null);
      setAuthError(msg);
      throw new Error(msg);
    }
  };

  const logout = async () => {
    if (user) {
      await fbSignOut(auth);
    }
    setUser(null);
    setProfile(null);
    setDemoRole(null);
    clearAuthError();
    initialPortalSetRef.current = null;
    setActivePortal('sales');
  };

  const saveUserProfile = async (data: {
    fullName: string;
    officeRole: OfficeRole | string;
    phone?: string;
    photoURL?: string;
  }) => {
    if (!profile) return;
    const updated: UserProfile = {
      ...profile,
      ...data,
    };
    setProfile(updated);
    if (user) {
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          fullName: data.fullName,
          officeRole: data.officeRole,
          phone: data.phone || '',
          photoURL: data.photoURL || '',
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
      }
    }
  };

  // Determine if the user is verified administrator
  const isAdmin = useMemo(() => {
    if (demoRole === 'admin') return true;
    if (user?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase() && user?.emailVerified) return true;
    if (profile?.accountType === 'admin') return true;
    return false;
  }, [user, profile, demoRole]);

  // Is profile completion required for salesperson?
  const needsProfileCompletion = useMemo(() => {
    if (!profile) return false;
    if (isAdmin) return false;
    return !profile.officeRole || profile.officeRole.trim() === '';
  }, [profile, isAdmin]);

  // Staff list listener (Admin Only)
  useEffect(() => {
    if (!isAdmin || !user) {
      setStaffUsers([]);
      return;
    }

    const unsub = onSnapshot(
      query(collection(db, 'users'), limit(200)),
      (snap) => {
        const list: UserProfile[] = [];
        snap.forEach((docSnap) => {
          list.push(docSnap.data() as UserProfile);
        });
        setStaffUsers(list);
      },
      (err) => {
        console.warn('Staff users listener error:', err.message);
      }
    );
    return () => unsub();
  }, [isAdmin, user?.uid]);

  // Inventory movements listener (Admin Only)
  useEffect(() => {
    if (!isAdmin || !user) {
      setInventoryMovements([]);
      return;
    }

    const movQuery = query(collection(db, 'inventory_movements'), orderBy('createdAt', 'desc'), limit(200));
    const unsub = onSnapshot(
      movQuery,
      (snap) => {
        const list: InventoryMovement[] = [];
        snap.forEach((docSnap) => {
          list.push(docSnap.data() as InventoryMovement);
        });
        setInventoryMovements(list);
      },
      (err) => {
        console.warn('Inventory movements listener error:', err.message);
      }
    );
    return () => unsub();
  }, [isAdmin, user?.uid]);

  // Store Settings listener
  useEffect(() => {
    if (!user) return;
    const unsub = onSnapshot(
      doc(db, 'settings', 'general'),
      (snap) => {
        if (snap.exists()) {
          setStoreSettings({ ...DEFAULT_STORE_SETTINGS, ...(snap.data() as Partial<StoreSettings>) });
        }
      },
      () => {
        // ignore if not initialized yet
      }
    );
    return () => unsub();
  }, [user?.uid]);

  const toggleStaffActiveStatus = async (uid: string, currentActive: boolean) => {
    if (!isAdmin) return;
    try {
      await updateDoc(doc(db, 'users', uid), { active: !currentActive });
      setStaffUsers((prev) =>
        prev.map((u) => (u.uid === uid ? { ...u, active: !currentActive } : u))
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  };

  // Seed sample products if database is empty (only admin can write products)
  const seedInitialProductsIfEmpty = async () => {
    if (!isAdmin) return;
    try {
      const snap = await getDocs(collection(db, 'products'));
      if (snap.empty) {
        const batch = writeBatch(db);
        SAMPLE_PRODUCTS.forEach((p) => {
          const ref = doc(db, 'products', p.productId);
          batch.set(ref, p);
        });
        await batch.commit();
      }
    } catch (err) {
      console.warn('Could not auto-seed sample products:', err);
    }
  };

  // Reset inventory to sample catalogue (Admin function)
  const resetToSampleInventory = async () => {
    if (!isAdmin) return;
    try {
      setIsProductsLoading(true);
      const batch = writeBatch(db);
      SAMPLE_PRODUCTS.forEach((p) => {
        const ref = doc(db, 'products', p.productId);
        batch.set(ref, p);
      });
      await batch.commit();
    } catch (err) {
      console.error('Error resetting sample inventory:', err);
      setProducts(SAMPLE_PRODUCTS);
    } finally {
      setIsProductsLoading(false);
    }
  };

  // Real-time products listener
  useEffect(() => {
    setIsProductsLoading(true);
    if (!user && !demoRole) {
      setProducts(SAMPLE_PRODUCTS);
      setIsProductsLoading(false);
      return;
    }

    const prodCol = query(collection(db, 'products'), limit(500));
    const unsubscribe = onSnapshot(
      prodCol,
      (snapshot) => {
        if (snapshot.empty) {
          if (isAdmin && user) {
            seedInitialProductsIfEmpty();
          }
          setProducts(SAMPLE_PRODUCTS);
        } else {
          const list: Product[] = [];
          snapshot.forEach((docSnap) => {
            list.push(docSnap.data() as Product);
          });
          setProducts(list);
        }
        setIsProductsLoading(false);
      },
      (error) => {
        console.warn('Products onSnapshot error, using local fallback:', error.message);
        setProducts(SAMPLE_PRODUCTS);
        setIsProductsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user?.uid, demoRole, isAdmin]);

  // Real-time sales listener (Restricted: Admin sees all, Salesperson sees only theirs)
  useEffect(() => {
    if (!profile) {
      setSales([]);
      setIsSalesLoading(false);
      return;
    }

    if (!user && demoRole) {
      setIsSalesLoading(false);
      return;
    }

    setIsSalesLoading(true);
    let salesQuery = query(collection(db, 'sales'), orderBy('createdAt', 'desc'), limit(200));

    if (!isAdmin && profile.uid) {
      salesQuery = query(
        collection(db, 'sales'),
        where('salespersonUid', '==', profile.uid),
        limit(200)
      );
    }

    const unsubscribe = onSnapshot(
      salesQuery,
      (snapshot) => {
        const list: Sale[] = [];
        snapshot.forEach((docSnap) => {
          list.push(docSnap.data() as Sale);
        });
        list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setSales(list);
        setIsSalesLoading(false);
      },
      (error) => {
        console.warn('Sales query error:', error.message);
        setIsSalesLoading(false);
      }
    );

    return () => unsubscribe();
  }, [profile?.uid, user?.uid, demoRole, isAdmin]);

  // Product CRUD
  const addProduct = async (data: Omit<Product, 'productId' | 'createdAt' | 'updatedAt'>): Promise<string> => {
    const productId = `prod_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const newProd: Product = {
      ...data,
      productId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    try {
      await setDoc(doc(db, 'products', productId), newProd);
      if (user) {
        const movementId = `mov_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const movement: InventoryMovement = {
          movementId,
          productId,
          quantityChanged: newProd.stockQuantity,
          movementType: 'restock',
          performedBy: user.uid,
          createdAt: new Date().toISOString(),
        };
        await setDoc(doc(db, 'inventory_movements', movementId), movement);
      }
      setProducts((prev) => [newProd, ...prev]);
      return productId;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `products/${productId}`);
      return productId;
    }
  };

  const updateProduct = async (productId: string, data: Partial<Product>) => {
    const prevProduct = products.find((p) => p.productId === productId);
    const updatedData = {
      ...data,
      updatedAt: new Date().toISOString(),
    };

    try {
      await updateDoc(doc(db, 'products', productId), updatedData);
      if (user && prevProduct && typeof data.stockQuantity === 'number' && data.stockQuantity !== prevProduct.stockQuantity) {
        const diff = data.stockQuantity - prevProduct.stockQuantity;
        const movementId = `mov_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const movement: InventoryMovement = {
          movementId,
          productId,
          quantityChanged: diff,
          movementType: diff > 0 ? 'restock' : 'adjustment',
          performedBy: user.uid,
          createdAt: new Date().toISOString(),
        };
        await setDoc(doc(db, 'inventory_movements', movementId), movement);
      }
      setProducts((prev) => prev.map((p) => (p.productId === productId ? { ...p, ...updatedData } : p)));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `products/${productId}`);
    }
  };

  const deleteProduct = async (productId: string) => {
    try {
      await deleteDoc(doc(db, 'products', productId));
      setProducts((prev) => prev.filter((p) => p.productId !== productId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `products/${productId}`);
    }
  };

  // Cart operations
  const setPricingMode = (newMode: PricingMode) => {
    setPricingModeState(newMode);
    setCart((prevCart) =>
      prevCart.map((item) => {
        const targetProd = products.find((p) => p.productId === item.productId);
        let unitPrice = item.unitPrice;

        if (targetProd) {
          if (item.selectedSize) {
            const sizeObj = targetProd.sizes.find((s) => s.id === item.selectedSize?.id);
            if (sizeObj) {
              unitPrice = newMode === 'retail' ? sizeObj.retailPrice : sizeObj.smallBusinessPrice;
            }
          } else {
            unitPrice = newMode === 'retail' ? targetProd.retailPrice : targetProd.smallBusinessPrice;
          }
        }

        return {
          ...item,
          unitPrice,
          lineTotal: unitPrice * item.quantity,
        };
      })
    );
  };

  const addToCart = (product: Product, size?: ProductSize, colour?: ProductColour, quantity = 1) => {
    const sizeId = size ? size.id : 'default';
    const colourId = colour ? colour.id : 'default';
    const cartItemId = `${product.productId}_${sizeId}_${colourId}`;

    let unitPrice = pricingMode === 'retail' ? product.retailPrice : product.smallBusinessPrice;
    if (size) {
      unitPrice = pricingMode === 'retail' ? size.retailPrice : size.smallBusinessPrice;
    }

    const availableStock = size
      ? size.stockQuantity
      : colour
      ? colour.stockQuantity
      : product.stockQuantity;

    setCart((prevCart) => {
      const existingIndex = prevCart.findIndex((item) => item.cartItemId === cartItemId);
      if (existingIndex >= 0) {
        const updated = [...prevCart];
        const newQty = Math.min(availableStock, updated[existingIndex].quantity + quantity);
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: newQty,
          lineTotal: unitPrice * newQty,
        };
        return updated;
      } else {
        const safeQty = Math.min(availableStock, Math.max(1, quantity));
        const newItem: CartItem = {
          cartItemId,
          productId: product.productId,
          name: product.name,
          category: product.category,
          imageURL: product.imageURL,
          pricingType: product.pricingType,
          selectedSize: size,
          selectedColour: colour,
          unitPrice,
          quantity: safeQty,
          lineTotal: unitPrice * safeQty,
        };
        return [...prevCart, newItem];
      }
    });
  };

  const updateCartQuantity = (cartItemId: string, newQty: number) => {
    if (newQty <= 0) {
      removeFromCart(cartItemId);
      return;
    }
    setCart((prevCart) =>
      prevCart.map((item) => {
        if (item.cartItemId === cartItemId) {
          const prod = products.find((p) => p.productId === item.productId);
          const maxStock = item.selectedSize
            ? prod?.sizes.find((s) => s.id === item.selectedSize?.id)?.stockQuantity ?? item.selectedSize.stockQuantity
            : item.selectedColour
            ? prod?.colours.find((c) => c.id === item.selectedColour?.id)?.stockQuantity ?? item.selectedColour.stockQuantity
            : prod?.stockQuantity ?? 9999;

          const clampedQty = Math.min(maxStock, newQty);
          return {
            ...item,
            quantity: clampedQty,
            lineTotal: item.unitPrice * clampedQty,
          };
        }
        return item;
      })
    );
  };

  const removeFromCart = (cartItemId: string) => {
    setCart((prevCart) => prevCart.filter((item) => item.cartItemId !== cartItemId));
  };

  const clearCart = () => {
    setCart([]);
    setDiscountValue(0);
    setDiscountType('none');
    setAmountPaid(0);
    setCheckoutError(null);
  };

  // Calculations with Discount Permission enforcement
  const subtotal = useMemo(() => {
    return cart.reduce((acc, item) => acc + item.lineTotal, 0);
  }, [cart]);

  const discountAmount = useMemo(() => {
    if (discountType === 'none' || discountValue <= 0) return 0;
    const perms = storeSettings.discountPermissions;
    if (!isAdmin && perms && !perms.allowSalespersonDiscounts) return 0;

    if (discountType === 'percentage') {
      const maxPct = !isAdmin && perms ? perms.maxDiscountPercentage : 100;
      const pct = Math.min(maxPct, Math.max(0, discountValue));
      return Math.round((subtotal * pct) / 100);
    }
    const maxFixed = !isAdmin && perms ? perms.maxFixedDiscount : subtotal;
    return Math.min(subtotal, maxFixed, Math.max(0, Math.round(discountValue)));
  }, [subtotal, discountType, discountValue, isAdmin, storeSettings.discountPermissions]);

  const grandTotal = useMemo(() => {
    return Math.max(0, subtotal - discountAmount);
  }, [subtotal, discountAmount]);

  const change = useMemo(() => {
    if (amountPaid <= 0) return 0;
    return Math.max(0, amountPaid - grandTotal);
  }, [amountPaid, grandTotal]);

  const isPaymentValid = useMemo(() => {
    if (grandTotal === 0) return true;
    return amountPaid >= grandTotal;
  }, [amountPaid, grandTotal]);

  // Complete Sale (Atomic Checkout with stock deduction and inventory_movements audit log)
  const completeSale = async (): Promise<Sale> => {
    if (isCheckingOut) {
      throw new Error('Transaction already in progress.');
    }
    if (cart.length === 0) {
      throw new Error('Cart is empty.');
    }
    if (!isPaymentValid) {
      const msg = `Insufficient payment. Grand total is ₦${grandTotal.toLocaleString()}, but ₦${amountPaid.toLocaleString()} was entered.`;
      setCheckoutError(msg);
      throw new Error(msg);
    }
    if (!isOnline && user) {
      const msg = 'You are offline. A sale cannot be recorded until internet connection to Firebase is restored.';
      setCheckoutError(msg);
      throw new Error(msg);
    }

    setIsCheckingOut(true);
    setCheckoutError(null);

    const saleId = `sale_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const dateNow = new Date();
    const dateStr = dateNow.toISOString().slice(0, 10).replace(/-/g, '');
    const randomSuffix = Math.floor(100 + Math.random() * 900);
    const receiptNumber = `TSC-${dateStr}-${randomSuffix}`;

    const saleData: Sale = {
      saleId,
      receiptNumber,
      salespersonUid: profile?.uid || user?.uid || 'staff_anonymous',
      salespersonName: profile?.fullName || 'Sales Cashier',
      salespersonRole: profile?.officeRole || 'Cashier',
      pricingMode,
      items: cart.map((c) => ({
        productId: c.productId,
        name: c.name,
        sizeLabel: c.selectedSize?.label,
        colourName: c.selectedColour?.name,
        unitPrice: c.unitPrice,
        quantity: c.quantity,
        lineTotal: c.lineTotal,
        imageURL: c.imageURL,
      })),
      subtotal,
      discountType,
      discountValue,
      discountAmount,
      grandTotal,
      amountPaid: amountPaid || grandTotal,
      change,
      createdAt: new Date().toISOString(),
    };

    try {
      if (user) {
        // Real authenticated Firebase atomic transaction
        await runTransaction(db, async (transaction) => {
          const productUpdates: { ref: any; updatedProduct: Product; movement: InventoryMovement }[] = [];

          for (let i = 0; i < cart.length; i++) {
            const cartItem = cart[i];
            const productRef = doc(db, 'products', cartItem.productId);
            const prodDoc = await transaction.get(productRef);

            if (!prodDoc.exists()) {
              throw new Error(`Product "${cartItem.name}" no longer exists in catalogue.`);
            }

            const prodData = prodDoc.data() as Product;
            const updatedSizes = [...(prodData.sizes || [])];
            const updatedColours = [...(prodData.colours || [])];
            let variationId: string | undefined;

            if (cartItem.selectedSize) {
              const sizeIdx = updatedSizes.findIndex((s) => s.id === cartItem.selectedSize?.id);
              if (sizeIdx >= 0) {
                if (updatedSizes[sizeIdx].stockQuantity < cartItem.quantity) {
                  throw new Error(`Insufficient stock for "${cartItem.name} (${cartItem.selectedSize.label})". Available: ${updatedSizes[sizeIdx].stockQuantity}`);
                }
                updatedSizes[sizeIdx] = {
                  ...updatedSizes[sizeIdx],
                  stockQuantity: updatedSizes[sizeIdx].stockQuantity - cartItem.quantity,
                };
                variationId = cartItem.selectedSize.id;
              }
            } else if (cartItem.selectedColour) {
              const colIdx = updatedColours.findIndex((c) => c.id === cartItem.selectedColour?.id);
              if (colIdx >= 0) {
                if (updatedColours[colIdx].stockQuantity < cartItem.quantity) {
                  throw new Error(`Insufficient stock for "${cartItem.name} (${cartItem.selectedColour.name})". Available: ${updatedColours[colIdx].stockQuantity}`);
                }
                updatedColours[colIdx] = {
                  ...updatedColours[colIdx],
                  stockQuantity: updatedColours[colIdx].stockQuantity - cartItem.quantity,
                };
                variationId = cartItem.selectedColour.id;
              }
            }

            if (prodData.stockQuantity < cartItem.quantity) {
              throw new Error(`Insufficient stock for "${cartItem.name}". Available: ${prodData.stockQuantity}`);
            }

            const updatedProd: Product = {
              ...prodData,
              sizes: updatedSizes,
              colours: updatedColours,
              stockQuantity: prodData.stockQuantity - cartItem.quantity,
              updatedAt: new Date().toISOString(),
            };

            const movementId = `mov_${Date.now()}_${i}_${Math.random().toString(36).substring(2, 6)}`;
            const movement: InventoryMovement = {
              movementId,
              productId: cartItem.productId,
              variationId,
              quantityChanged: -cartItem.quantity,
              movementType: 'sale',
              referenceSaleId: saleId,
              performedBy: user.uid,
              createdAt: new Date().toISOString(),
            };

            productUpdates.push({ ref: productRef, updatedProduct: updatedProd, movement });
          }

          for (const update of productUpdates) {
            transaction.update(update.ref, {
              stockQuantity: update.updatedProduct.stockQuantity,
              sizes: update.updatedProduct.sizes,
              colours: update.updatedProduct.colours,
              updatedAt: update.updatedProduct.updatedAt,
            });
            transaction.set(doc(db, 'inventory_movements', update.movement.movementId), update.movement);
          }

          transaction.set(doc(db, 'sales', saleId), saleData);
        });
      } else if (demoRole) {
        // Demo mode local state deduction
        setProducts((prev) =>
          prev.map((p) => {
            const matchingItems = cart.filter((c) => c.productId === p.productId);
            if (matchingItems.length === 0) return p;
            const totalQty = matchingItems.reduce((sum, c) => sum + c.quantity, 0);
            return {
              ...p,
              stockQuantity: Math.max(0, p.stockQuantity - totalQty),
            };
          })
        );
      }

      try {
        confetti({
          particleCount: 60,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#12A84A', '#1769E0', '#071B3A'],
        });
      } catch {
        // no-op
      }

      setLastSale(saleData);
      if (!user) {
        setSales((prev) => [saleData, ...prev]);
      }
      clearCart();
      return saleData;
    } catch (err: any) {
      console.error('Checkout error:', err);
      const errorMsg = err?.message || 'Failed to save transaction to Firebase. Please verify stock and connection.';
      setCheckoutError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setIsCheckingOut(false);
    }
  };

  // Settings
  const updateStoreSettings = async (newSettings: Partial<StoreSettings>) => {
    const updated = { ...storeSettings, ...newSettings };
    setStoreSettings(updated);
    if (isAdmin && user) {
      try {
        await setDoc(doc(db, 'settings', 'general'), updated);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'settings/general');
      }
    }
  };

  const updateDisplaySettings = async (newDisplay: Partial<DisplaySettings>) => {
    const updated = { ...displaySettings, ...newDisplay };
    setDisplaySettings(updated);
    if (profile) {
      const updatedProfile = { ...profile, displaySettings: updated };
      setProfile(updatedProfile);
      if (user) {
        try {
          await updateDoc(doc(db, 'users', user.uid), { displaySettings: updated });
        } catch {
          // ignore
        }
      }
    }
  };

  const restoreDefaultDisplaySettings = async () => {
    setDisplaySettings(DEFAULT_DISPLAY_SETTINGS);
    if (profile) {
      const updatedProfile = { ...profile, displaySettings: DEFAULT_DISPLAY_SETTINGS };
      setProfile(updatedProfile);
      if (user) {
        try {
          await updateDoc(doc(db, 'users', user.uid), { displaySettings: DEFAULT_DISPLAY_SETTINGS });
        } catch {
          // ignore
        }
      }
    }
  };

  return (
    <AppContext.Provider
      value={{
        user,
        profile,
        isAdmin,
        isAuthLoading,
        isAuthSubmitting,
        authError,
        authErrorCode,
        clearAuthError,
        needsProfileCompletion,
        activePortal,
        setActivePortal,
        loginWithGoogle,
        loginWithEmail,
        registerWithEmail,
        resetPassword,
        loginAsDemoUser,
        logout,
        saveUserProfile,

        staffUsers,
        toggleStaffActiveStatus,

        products,
        isProductsLoading,
        pricingMode,
        setPricingMode,
        addProduct,
        updateProduct,
        deleteProduct,
        resetToSampleInventory,

        cart,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        discountType,
        setDiscountType,
        discountValue,
        setDiscountValue,
        amountPaid,
        setAmountPaid,

        subtotal,
        discountAmount,
        grandTotal,
        change,
        isPaymentValid,

        isCheckingOut,
        checkoutError,
        lastSale,
        completeSale,

        sales,
        isSalesLoading,
        inventoryMovements,

        storeSettings,
        updateStoreSettings,
        displaySettings,
        updateDisplaySettings,
        restoreDefaultDisplaySettings,

        isOnline,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
