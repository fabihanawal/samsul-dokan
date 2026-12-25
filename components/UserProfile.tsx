import React, { useState } from 'react';
import { MapPin, Plus, Trash2, Check, LogOut, Edit2, ArrowLeft, Loader2 } from 'lucide-react';
import { UserProfile } from '../types';
import {
  updateUserProfileInfo,
  addUserAddress,
  setDefaultUserAddress,
  deleteUserAddress
} from '../firebase';

interface UserProfileProps {
  user: UserProfile;
  onUpdateUser: (updatedProfile: UserProfile) => void;
  onLogout: () => void;
  onBackToStore: () => void;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}

export const UserProfileView: React.FC<UserProfileProps> = ({
  user,
  onUpdateUser,
  onLogout,
  onBackToStore,
  showToast
}) => {
  const [isEditingInfo, setIsEditingInfo] = useState(false);
  const [savingInfo, setSavingInfo] = useState(false);
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone);
  const [marketingOptIn, setMarketingOptIn] = useState(user.marketingOptIn !== false);

  const [isAddingAddress, setIsAddingAddress] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);
  const [newLabel, setNewLabel] = useState('বাসা');
  const [newAddressText, setNewAddressText] = useState('');

  const saveProfileInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('নাম খালি রাখা যাবে না', 'error');
      return;
    }

    setSavingInfo(true);
    try {
      await updateUserProfileInfo(user.uid, {
        name: name.trim(),
        phone: phone.trim(),
        marketingOptIn
      });
      onUpdateUser({ ...user, name: name.trim(), phone: phone.trim(), marketingOptIn });
      setIsEditingInfo(false);
      showToast('প্রোফাইল সফলভাবে আপডেট হয়েছে');
    } catch {
      showToast('প্রোফাইল আপডেট করতে সমস্যা হয়েছে', 'error');
    } finally {
      setSavingInfo(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newAddressText.trim().length < 5) {
      showToast('সম্পূর্ণ ডেলিভারি ঠিকানা লিখুন', 'error');
      return;
    }

    setSavingAddress(true);
    try {
      const added = await addUserAddress(user.uid, {
        label: newLabel || 'বাসা',
        address: newAddressText.trim(),
        isDefault: user.addresses.length === 0
      });
      onUpdateUser({ ...user, addresses: [...user.addresses, added] });
      setNewAddressText('');
      setIsAddingAddress(false);
      showToast('নতুন ঠিকানা সংরক্ষিত হয়েছে');
    } catch {
      showToast('ঠিকানা সংরক্ষণ করতে সমস্যা হয়েছে', 'error');
    } finally {
      setSavingAddress(false);
    }
  };

  const handleDeleteAddress = async (id: string) => {
    try {
      await deleteUserAddress(user.uid, id);
      const remaining = user.addresses.filter((a) => a.id !== id);
      if (remaining.length > 0 && !remaining.some((a) => a.isDefault)) {
        const updated = await setDefaultUserAddress(user.uid, remaining[0].id, remaining);
        onUpdateUser({ ...user, addresses: updated });
      } else {
        onUpdateUser({ ...user, addresses: remaining });
      }
      showToast('ঠিকানা মুছে ফেলা হয়েছে');
    } catch {
      showToast('ঠিকানা মুছতে সমস্যা হয়েছে', 'error');
    }
  };

  const handleSetDefaultAddress = async (id: string) => {
    try {
      const updated = await setDefaultUserAddress(user.uid, id, user.addresses);
      onUpdateUser({ ...user, addresses: updated });
      showToast('প্রধান ঠিকানা পরিবর্তন করা হয়েছে');
    } catch {
      showToast('ঠিকানা আপডেট করতে সমস্যা হয়েছে', 'error');
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-10 px-4 sm:px-6 animate-fade-in space-y-8">
      <div className="flex items-center justify-between gap-4">
        <button
          onClick={onBackToStore}
          className="text-sm font-medium text-[#4B5751] hover:text-[#0F5C3F] inline-flex items-center gap-2 transition-colors whitespace-nowrap"
        >
          <ArrowLeft size={16} />
          <span>কেনাকাটায় ফিরে যান</span>
        </button>

        <button
          onClick={onLogout}
          className="text-sm font-medium text-red-700 hover:text-red-800 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-200 bg-white hover:bg-red-50 transition-colors whitespace-nowrap"
        >
          <LogOut size={15} />
          <span>লগআউট</span>
        </button>
      </div>

      {/* Account Header */}
      <section className="bg-white border border-[#E2E6E1] rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center gap-6">
        {user.photoURL ? (
          <img
            src={user.photoURL}
            alt={user.name}
            referrerPolicy="no-referrer"
            className="w-20 h-20 rounded-2xl object-cover border border-[#E2E6E1] shrink-0"
          />
        ) : (
          <div className="w-20 h-20 rounded-2xl bg-[#EBF4F0] text-[#0F5C3F] flex items-center justify-center font-display text-3xl shrink-0">
            {user.name.charAt(0).toUpperCase()}
          </div>
        )}

        <div className="flex-1 min-w-0">
          {!isEditingInfo ? (
            <>
              <div className="flex items-center gap-3">
                <h2 className="font-display text-2xl sm:text-3xl text-[#141C18] truncate">
                  {user.name}
                </h2>
                <button
                  onClick={() => {
                    setName(user.name);
                    setPhone(user.phone);
                    setMarketingOptIn(user.marketingOptIn !== false);
                    setIsEditingInfo(true);
                  }}
                  className="p-2 text-[#6C7771] hover:text-[#0F5C3F] hover:bg-[#F1F3EF] rounded-lg transition-colors"
                  title="তথ্য পরিবর্তন করুন"
                >
                  <Edit2 size={15} />
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-sm text-[#4B5751] mt-1.5">
                <span>{user.email}</span>
                <span aria-hidden="true" className="text-[#C5CCC3]">·</span>
                <span className="tabular-nums">{user.phone || 'মোবাইল নম্বর যোগ করা হয়নি'}</span>
              </div>
            </>
          ) : (
            <form onSubmit={saveProfileInfo} className="space-y-4 max-w-lg">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-[#4B5751] block mb-1">আপনার নাম</label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full h-10 px-3.5 bg-[#F8F9F7] border border-[#E2E6E1] focus:border-[#0F5C3F] rounded-lg text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[#4B5751] block mb-1">মোবাইল নম্বর</label>
                  <input
                    type="tel"
                    maxLength={20}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="w-full h-10 px-3.5 bg-[#F8F9F7] border border-[#E2E6E1] focus:border-[#0F5C3F] rounded-lg text-sm outline-none tabular-nums"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs text-[#4B5751] cursor-pointer">
                <input
                  type="checkbox"
                  checked={marketingOptIn}
                  onChange={(e) => setMarketingOptIn(e.target.checked)}
                  className="w-4 h-4 accent-[#0F5C3F]"
                />
                <span>বিশেষ অফার ও কুপনের খবর পেতে চাই</span>
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={savingInfo}
                  className="bg-[#0F5C3F] hover:bg-[#0B4630] text-white px-4 py-2 rounded-lg text-sm font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-60"
                >
                  {savingInfo && <Loader2 size={14} className="animate-spin" />}
                  <span>সংরক্ষণ করুন</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditingInfo(false)}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-[#4B5751] hover:bg-[#F1F3EF] transition-colors"
                >
                  বাতিল
                </button>
              </div>
            </form>
          )}
        </div>
      </section>

      {/* Saved Addresses */}
      <section className="bg-white border border-[#E2E6E1] rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E2E6E1]">
          <div>
            <h3 className="font-display text-xl text-[#141C18]">সংরক্ষিত ডেলিভারি ঠিকানা</h3>
            <p className="text-xs text-[#6C7771] mt-0.5">দ্রুত চেকআউটের জন্য আপনার ঠিকানাসমূহ</p>
          </div>

          {!isAddingAddress && (
            <button
              onClick={() => setIsAddingAddress(true)}
              className="bg-[#0F5C3F] hover:bg-[#0B4630] text-white px-4 py-2 rounded-lg text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Plus size={16} />
              <span>নতুন ঠিকানা</span>
            </button>
          )}
        </div>

        {isAddingAddress && (
          <form onSubmit={handleAddAddress} className="p-5 rounded-xl bg-[#F8F9F7] border border-[#E2E6E1] space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-medium text-[#4B5751] block mb-1">ধরন</label>
                <select
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  className="w-full h-10 px-3 bg-white border border-[#E2E6E1] rounded-lg text-sm outline-none focus:border-[#0F5C3F]"
                >
                  <option value="বাসা">বাসা</option>
                  <option value="অফিস">অফিস</option>
                  <option value="গ্রামের বাড়ি">গ্রামের বাড়ি</option>
                  <option value="অন্যান্য">অন্যান্য</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-[#4B5751] block mb-1">পূর্ণাঙ্গ ঠিকানা</label>
                <input
                  type="text"
                  required
                  minLength={5}
                  maxLength={300}
                  value={newAddressText}
                  onChange={(e) => setNewAddressText(e.target.value)}
                  placeholder="গ্রাম/মহল্লা, বাড়ি নং, বদলগাছী, নওগাঁ"
                  className="w-full h-10 px-3.5 bg-white border border-[#E2E6E1] rounded-lg text-sm outline-none focus:border-[#0F5C3F]"
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={savingAddress}
                className="bg-[#0F5C3F] hover:bg-[#0B4630] text-white px-5 py-2 rounded-lg text-sm font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-60"
              >
                {savingAddress && <Loader2 size={14} className="animate-spin" />}
                <span>ঠিকানা সংরক্ষণ করুন</span>
              </button>
              <button
                type="button"
                onClick={() => setIsAddingAddress(false)}
                className="px-4 py-2 rounded-lg text-sm font-medium text-[#4B5751] hover:bg-[#E2E6E1]/60 transition-colors"
              >
                বাতিল
              </button>
            </div>
          </form>
        )}

        {user.addresses.length === 0 ? (
          <div className="py-12 text-center border border-dashed border-[#D3D9D1] rounded-xl">
            <MapPin size={24} className="mx-auto text-[#6C7771] mb-2" />
            <p className="text-sm text-[#4B5751]">এখনও কোনো ঠিকানা সংরক্ষিত নেই।</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {user.addresses.map((addr) => (
              <div
                key={addr.id}
                className={`p-5 rounded-xl border transition-colors flex flex-col justify-between ${
                  addr.isDefault ? 'border-[#0F5C3F] bg-[#EBF4F0]/40' : 'border-[#E2E6E1] bg-white'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="font-semibold text-[#141C18]">{addr.label}</span>
                    {addr.isDefault && (
                      <span className="inline-flex items-center gap-1 text-[#0F5C3F] font-medium">
                        <Check size={13} /> প্রধান ঠিকানা
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-[#4B5751] leading-relaxed">{addr.address}</p>
                </div>

                <div className="flex items-center justify-between mt-4 pt-3 border-t border-[#E2E6E1] text-xs">
                  {!addr.isDefault ? (
                    <button
                      onClick={() => handleSetDefaultAddress(addr.id)}
                      className="text-[#0F5C3F] hover:underline font-medium"
                    >
                      প্রধান হিসেবে সেট করুন
                    </button>
                  ) : (
                    <span className="text-[#6C7771]">ডিফল্ট ঠিকানা</span>
                  )}

                  <button
                    onClick={() => handleDeleteAddress(addr.id)}
                    className="text-red-600 hover:text-red-800 p-1 rounded hover:bg-red-50 transition-colors"
                    title="ঠিকানা মুছুন"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
