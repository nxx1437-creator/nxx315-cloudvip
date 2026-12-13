import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient.js';

export default function useSession() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [needsTermsAcceptance, setNeedsTermsAcceptance] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

useEffect(() => {
    let alive = true;

    // Chốt chặn: sau 8 giây vẫn chưa xong (WebView TikTok/Zalo treo, mạng chặn...) thì thoát trạng thái đang tải
    const failSafe = setTimeout(() => {
      if (alive) setLoading(false);
    }, 8000);

    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        if (!alive) return;
        setSession(session);
        if (session?.user) {
          checkProfile(session.user.id);
        } else {
          setLoading(false);
        }
      })
      .catch((err) => {
        console.error("getSession error:", err);
        if (alive) setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session?.user) {
        // Không await ở đây: gọi Supabase ngay trong callback này có thể bị treo
        setTimeout(() => checkProfile(session.user.id), 0);
      } else {
        setNeedsTermsAcceptance(false);
        setIsAdmin(false);
        setLoading(false);
      }
    });

    return () => {
      alive = false;
      clearTimeout(failSafe);
      subscription.unsubscribe();
    };
  }, []);

  const checkProfile = async (userId) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('terms_accepted_at, terms_version, is_admin')
        .eq('id', userId)
        .single();

      if (error) throw error;

      setIsAdmin(data?.is_admin === true);

      if (data?.is_admin === true) {
        setNeedsTermsAcceptance(false);
        setLoading(false);
        return;
      }

      const CURRENT_TERMS_VERSION = '2026-08-25';
      
      if (!data?.terms_accepted_at || data?.terms_version !== CURRENT_TERMS_VERSION) {
        setNeedsTermsAcceptance(true);
      } else {
        setNeedsTermsAcceptance(false);
      }
    } catch (error) {
      console.error('Error checking profile:', error);
      setNeedsTermsAcceptance(true);
    } finally {
      setLoading(false);
    }
  };

  const acceptTerms = async (userId) => {
    if (!userId) return { success: false, error: 'Không có user ID' };

    const { error } = await supabase
      .from('profiles')
      .update({
        terms_accepted_at: new Date().toISOString(),
        terms_version: '2026-08-25'
      })
      .eq('id', userId);

    if (error) {
      console.error('Error accepting terms:', error);
      return { success: false, error: error.message };
    }

    setNeedsTermsAcceptance(false);
    return { success: true };
  };

  return {
    session,
    loading,
    needsTermsAcceptance,
    isAdmin,
    acceptTerms,
    user: session?.user || null
  };
}
