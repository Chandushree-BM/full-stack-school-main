"use client";

import { useUser } from "@clerk/nextjs";
import { useState, useEffect } from "react";
import Image from "next/image";
import { toast } from "react-toastify";
import { useRouter } from "next/navigation";

const SettingsPage = () => {
  const { user, isLoaded } = useUser();
  const role = user?.publicMetadata?.role as string;
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  // Debug logging
  if (isLoaded && !user) {
    console.log("Settings: User not loaded");
  }
  
  const [notifications, setNotifications] = useState({
    emailNotifications: true,
    examReminders: true,
    assignmentReminders: true,
    eventNotifications: true,
    announcementAlerts: true,
  });

  const [preferences, setPreferences] = useState({
    language: "English",
    timezone: "Asia/Kolkata",
    dateFormat: "DD/MM/YYYY",
  });

  const [privacy, setPrivacy] = useState({
    profileVisibility: "public",
    showEmail: true,
    showPhone: false,
  });

  // Load settings on mount
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const response = await fetch("/api/settings");
        if (response.ok) {
          const data = await response.json();
          if (data.settings) {
            if (data.settings.notifications) setNotifications(data.settings.notifications);
            if (data.settings.preferences) setPreferences(data.settings.preferences);
            if (data.settings.privacy) setPrivacy(data.settings.privacy);
          }
        }
      } catch (error) {
        console.error("Error loading settings:", error);
      }
    };

    if (user) {
      loadSettings();
    }
  }, [user]);

  const handleNotificationChange = (key: string) => {
    setNotifications((prev) => {
      const newValue = !prev[key as keyof typeof prev];
      const notifName = key.replace(/([A-Z])/g, ' $1').trim();
      
      if (newValue) {
        toast.success(`✅ ${notifName.charAt(0).toUpperCase() + notifName.slice(1)} enabled`);
      } else {
        toast.info(`🔕 ${notifName.charAt(0).toUpperCase() + notifName.slice(1)} disabled`);
      }
      
      return {
        ...prev,
        [key]: newValue,
      };
    });
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          notifications,
          preferences,
          privacy,
        }),
      });

      if (response.ok) {
        toast.success("✅ Settings saved successfully!");
      } else {
        toast.error("❌ Failed to save settings");
      }
    } catch (error) {
      console.error("Error saving settings:", error);
      toast.error("❌ Error saving settings");
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = () => {
    // Use Clerk's user button which has password management
    router.push('/user-profile?action=password');
    toast.info("🔐 To change your password, please use the profile menu in the top right corner.");
  };

  const handleUpdateEmail = () => {
    router.push('/user-profile?action=email');
    toast.info("📧 To update your email, please use the profile menu in the top right corner.");
  };

  const handleSystemPreferences = () => {
    router.push('/admin');
    toast.info("⚙️ Redirecting to admin dashboard...");
  };

  const handleDeleteAccount = async () => {
    const confirmed = window.confirm(
      "⚠️ WARNING: This will permanently delete your account and all associated data!\n\n" +
      "Are you absolutely sure you want to continue?\n\n" +
      "Type 'DELETE' in the next prompt to confirm."
    );
    
    if (!confirmed) {
      return;
    }

    const confirmText = window.prompt(
      "Type 'DELETE' (in capital letters) to confirm account deletion:"
    );

    if (confirmText === 'DELETE') {
      try {
        const response = await fetch('/api/account/delete', {
          method: 'DELETE',
        });

        if (response.ok) {
          toast.success("Account deletion initiated. Logging out...");
          setTimeout(() => {
            router.push('/logout');
          }, 2000);
        } else {
          toast.error("Failed to delete account. Please contact administrator.");
        }
      } catch (error) {
        console.error("Error deleting account:", error);
        toast.error("Error deleting account. Please contact administrator.");
      }
    } else {
      toast.info("Account deletion cancelled.");
    }
  };

  return (
    <div className="flex-1 p-4 flex flex-col gap-4">
      {!isLoaded ? (
        <div className="bg-white p-8 rounded-md text-center">
          <p className="text-gray-500">Loading...</p>
        </div>
      ) : !user ? (
        <div className="bg-white p-8 rounded-md text-center">
          <p className="text-gray-500">Please sign in to view settings.</p>
        </div>
      ) : (
        <>
      {/* HEADER */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Settings</h1>
        <button
          onClick={handleSave}
          disabled={loading}
          className="bg-lamaPurple text-white px-6 py-2 rounded-md hover:bg-opacity-90 transition-all disabled:bg-gray-400 disabled:cursor-not-allowed"
        >
          {loading ? "Saving..." : "Save Changes"}
        </button>
      </div>

      <div className="grid gap-4 grid-cols-1 xl:grid-cols-2">
        {/* NOTIFICATION SETTINGS */}
        <div className="bg-white p-6 rounded-md shadow-md">
          <div className="flex items-center gap-3 mb-4">
            <Image src="/announcement.png" alt="" width={24} height={24} />
            <h2 className="text-xl font-semibold">Notification Preferences</h2>
          </div>
          <p className="text-sm text-gray-500 mb-6">
            Manage how you receive notifications and alerts
          </p>

          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-md">
              <div>
                <p className="font-medium">Email Notifications</p>
                <p className="text-xs text-gray-500">Receive notifications via email</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifications.emailNotifications}
                  onChange={() => handleNotificationChange("emailNotifications")}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-lamaPurple"></div>
              </label>
            </div>

            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-md">
              <div>
                <p className="font-medium">Exam Reminders</p>
                <p className="text-xs text-gray-500">Get notified about upcoming exams</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifications.examReminders}
                  onChange={() => handleNotificationChange("examReminders")}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-lamaPurple"></div>
              </label>
            </div>

            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-md">
              <div>
                <p className="font-medium">Assignment Reminders</p>
                <p className="text-xs text-gray-500">Get notified about assignment deadlines</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifications.assignmentReminders}
                  onChange={() => handleNotificationChange("assignmentReminders")}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-lamaPurple"></div>
              </label>
            </div>

            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-md">
              <div>
                <p className="font-medium">Event Notifications</p>
                <p className="text-xs text-gray-500">Stay updated on school events</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifications.eventNotifications}
                  onChange={() => handleNotificationChange("eventNotifications")}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-lamaPurple"></div>
              </label>
            </div>

            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-md">
              <div>
                <p className="font-medium">Announcement Alerts</p>
                <p className="text-xs text-gray-500">Receive important announcements</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifications.announcementAlerts}
                  onChange={() => handleNotificationChange("announcementAlerts")}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-lamaPurple"></div>
              </label>
            </div>
          </div>
        </div>

        {/* GENERAL PREFERENCES */}
        <div className="bg-white p-6 rounded-md shadow-md">
          <div className="flex items-center gap-3 mb-4">
            <Image src="/setting.png" alt="" width={24} height={24} />
            <h2 className="text-xl font-semibold">General Preferences</h2>
          </div>
          <p className="text-sm text-gray-500 mb-6">
            Customize your application experience
          </p>

          <div className="space-y-4">
            <div className="p-3 bg-gray-50 rounded-md">
              <label className="block text-sm font-medium mb-2">Language</label>
              <select
                value={preferences.language}
                onChange={(e) => setPreferences({ ...preferences, language: e.target.value })}
                className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lamaPurple"
                disabled
              >
                <option value="English">English</option>
              </select>
              <p className="text-xs text-gray-400 mt-1">Only English is currently supported</p>
            </div>

            <div className="p-3 bg-gray-50 rounded-md">
              <label className="block text-sm font-medium mb-2">Timezone</label>
              <select
                value={preferences.timezone}
                onChange={(e) => setPreferences({ ...preferences, timezone: e.target.value })}
                className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lamaPurple"
                disabled
              >
                <option value="Asia/Kolkata">India Standard Time (IST)</option>
              </select>
              <p className="text-xs text-gray-400 mt-1">Fixed to IST timezone</p>
            </div>

            <div className="p-3 bg-gray-50 rounded-md">
              <label className="block text-sm font-medium mb-2">Date Format</label>
              <select
                value={preferences.dateFormat}
                onChange={(e) => setPreferences({ ...preferences, dateFormat: e.target.value })}
                className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lamaPurple"
              >
                <option>MM/DD/YYYY</option>
                <option>DD/MM/YYYY</option>
                <option>YYYY-MM-DD</option>
              </select>
            </div>
          </div>
        </div>

        {/* PRIVACY SETTINGS */}
        <div className="bg-white p-6 rounded-md shadow-md">
          <div className="flex items-center gap-3 mb-4">
            <Image src="/profile.png" alt="" width={24} height={24} />
            <h2 className="text-xl font-semibold">Privacy Settings</h2>
          </div>
          <p className="text-sm text-gray-500 mb-6">
            Control who can see your information
          </p>

          <div className="space-y-4">
            <div className="p-3 bg-gray-50 rounded-md">
              <label className="block text-sm font-medium mb-2">Profile Visibility</label>
              <select
                value={privacy.profileVisibility}
                onChange={(e) => setPrivacy({ ...privacy, profileVisibility: e.target.value })}
                className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lamaPurple"
              >
                <option value="public">Public</option>
                <option value="private">Private</option>
                <option value="school-only">School Only</option>
              </select>
            </div>

            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-md">
              <div>
                <p className="font-medium">Show Email Address</p>
                <p className="text-xs text-gray-500">Make email visible to others</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={privacy.showEmail}
                  onChange={() => setPrivacy({ ...privacy, showEmail: !privacy.showEmail })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-lamaPurple"></div>
              </label>
            </div>

            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-md">
              <div>
                <p className="font-medium">Show Phone Number</p>
                <p className="text-xs text-gray-500">Make phone visible to others</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={privacy.showPhone}
                  onChange={() => setPrivacy({ ...privacy, showPhone: !privacy.showPhone })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-lamaPurple"></div>
              </label>
            </div>
          </div>
        </div>

        {/* ACCOUNT MANAGEMENT */}
        <div className="bg-white p-6 rounded-md shadow-md">
          <div className="flex items-center gap-3 mb-4">
            <Image src="/logout.png" alt="" width={24} height={24} />
            <h2 className="text-xl font-semibold">Account Management</h2>
          </div>
          <p className="text-sm text-gray-500 mb-6">
            Manage your account settings
          </p>

          <div className="space-y-3">
            <button 
              onClick={handleChangePassword}
              className="w-full p-3 bg-lamaSkyLight hover:bg-lamaSky text-left rounded-md transition-colors"
            >
              <p className="font-medium">Change Password</p>
              <p className="text-xs text-gray-500">Update your account password</p>
            </button>

            <button 
              onClick={handleUpdateEmail}
              className="w-full p-3 bg-lamaYellowLight hover:bg-lamaYellow text-left rounded-md transition-colors"
            >
              <p className="font-medium">Update Email</p>
              <p className="text-xs text-gray-500">Change your email address</p>
            </button>

            {role === "admin" && (
              <button 
                onClick={handleSystemPreferences}
                className="w-full p-3 bg-lamaPurpleLight hover:bg-lamaPurple text-left rounded-md transition-colors"
              >
                <p className="font-medium">System Preferences</p>
                <p className="text-xs text-gray-500">Configure system-wide settings</p>
              </button>
            )}

            <button 
              onClick={handleDeleteAccount}
              className="w-full p-3 bg-red-100 hover:bg-red-200 text-left rounded-md transition-colors text-red-700"
            >
              <p className="font-medium">Delete Account</p>
              <p className="text-xs">Permanently delete your account</p>
            </button>
          </div>
        </div>
      </div>
      </>
      )}
    </div>
  );
};

export default SettingsPage;
