import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { uploadImageAsset } from '../firebase';
import { OfficeRole } from '../types';
import { UserCheck, Phone, User, Briefcase, Camera, Loader2 } from 'lucide-react';

const OFFICE_ROLES: OfficeRole[] = [
  'Cashier',
  'Sales Representative',
  'Shop Attendant',
  'Storekeeper',
  'Sales Supervisor',
  'Other',
];

export const ProfileCompletionModal: React.FC = () => {
  const { profile, saveUserProfile, needsProfileCompletion } = useApp();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [officeRole, setOfficeRole] = useState<OfficeRole | string>(
    profile?.officeRole || 'Cashier'
  );
  const [customRole, setCustomRole] = useState('');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [photoURL, setPhotoURL] = useState(profile?.photoURL || '');
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (profile) {
      setFullName(profile.fullName || '');
      setPhone(profile.phone || '');
      setPhotoURL(profile.photoURL || '');
    }
  }, [profile?.uid]);

  if (!needsProfileCompletion) return null;

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select a valid image file.');
      return;
    }
    setErrorMsg(null);
    setIsUploadingPhoto(true);
    try {
      const url = await uploadImageAsset(file, 'profiles');
      setPhotoURL(url);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to upload profile photo.');
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!fullName.trim()) {
      setErrorMsg('Please enter your full legal name.');
      return;
    }

    const finalRole = officeRole === 'Other' && customRole.trim() ? customRole.trim() : officeRole;
    if (!finalRole) {
      setErrorMsg('Please select your official office role.');
      return;
    }

    setIsSubmitting(true);
    try {
      await saveUserProfile({
        fullName: fullName.trim(),
        officeRole: finalRole,
        phone: phone.trim(),
        photoURL: photoURL.trim(),
      });
    } catch (err) {
      console.error(err);
      setErrorMsg('Could not save your profile. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto">
        <div className="text-center mb-5">
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-[#12A84A] mx-auto flex items-center justify-center mb-2.5 shadow-sm overflow-hidden relative border border-emerald-200">
            {photoURL ? (
              <img src={photoURL} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <UserCheck className="w-7 h-7" />
            )}
          </div>
          <h2 className="text-lg font-black text-[#071B3A]">Staff Profile Verification</h2>
          <p className="text-xs text-slate-500 mt-1">
            Welcome to Trusted SupermarketCal. Complete your staff credentials to open the sales register.
          </p>
        </div>

        {errorMsg && (
          <div className="mb-3 p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Optional Photo Upload */}
          <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
            <div>
              <div className="text-xs font-bold text-slate-700">Profile Photograph</div>
              <div className="text-[10px] text-slate-400">Optional staff avatar</div>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploadingPhoto}
              className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700 flex items-center gap-1.5"
            >
              {isUploadingPhoto ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Uploading...</span>
                </>
              ) : (
                <>
                  <Camera className="w-3.5 h-3.5 text-[#12A84A]" />
                  <span>{photoURL ? 'Change Photo' : 'Upload Photo'}</span>
                </>
              )}
            </button>
          </div>

          {/* Full Name */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Full Legal Name <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Adaeze Okafor"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold focus:ring-2 focus:ring-[#12A84A] focus:outline-none"
              />
            </div>
          </div>

          {/* Email (Auto-filled from Firebase Auth) */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Staff Email Address
            </label>
            <input
              type="email"
              disabled
              value={profile?.email || ''}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-500 text-xs font-medium cursor-not-allowed"
            />
            <span className="text-[10px] text-slate-400 block mt-0.5">
              Verified through your Firebase login session
            </span>
          </div>

          {/* Office Role / Position */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Office Role / Job Title <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Briefcase className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <select
                required
                value={officeRole}
                onChange={(e) => setOfficeRole(e.target.value)}
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold focus:ring-2 focus:ring-[#12A84A] focus:outline-none bg-white"
              >
                {OFFICE_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {officeRole === 'Other' && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Specify Role Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={customRole}
                onChange={(e) => setCustomRole(e.target.value)}
                placeholder="e.g. Inventory Clerk"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-[#12A84A] focus:outline-none"
              />
            </div>
          )}

          {/* Phone Number (Optional) */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Phone Number <span className="text-slate-400 font-normal">(Optional)</span>
            </label>
            <div className="relative">
              <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 0801 234 5678"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-[#12A84A] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting || isUploadingPhoto}
            className="w-full mt-2 py-3 px-4 rounded-2xl bg-[#12A84A] hover:bg-emerald-600 active:scale-98 text-white font-extrabold text-xs sm:text-sm shadow-lg shadow-emerald-700/20 transition-all disabled:opacity-60"
          >
            {isSubmitting ? 'Verifying & Saving...' : 'Complete Profile & Open Register'}
          </button>
        </form>
      </div>
    </div>
  );
};
