import React, { useEffect, useState } from 'react';
import styled from 'styled-components';
import { API_URL } from '../config';

const Container = styled.div`
  padding: 40px;
  color: white;
  max-width: 800px;
`;

const Header = styled.h1`
  font-size: 36px;
  font-weight: 700;
  margin-bottom: 32px;
`;

const Card = styled.div`
  background: rgba(17, 24, 39, 0.6);
  border: 1px solid rgba(16, 185, 129, 0.2);
  border-radius: 12px;
  padding: 32px;
`;

const Field = styled.div`
  margin-bottom: 24px;

  label {
    display: block;
    color: #10b981;
    font-weight: 600;
    margin-bottom: 8px;
  }

  p {
    color: #e5e7eb;
    font-size: 16px;
  }
`;

const ProfilePage: React.FC = () => {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadProfile = async () => {
    const token = localStorage.getItem('token');
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        // Check cache first (5 minute cache for profile)
        const cacheKey = 'profile_cache';
        const cacheTimeKey = 'profile_cache_time';
        const cacheTime = localStorage.getItem(cacheTimeKey);
        const cachedData = localStorage.getItem(cacheKey);
        
        const now = Date.now();
        const isCacheValid = cacheTime && cachedData && (now - parseInt(cacheTime)) < 300000; // 5 min cache
        
        if (isCacheValid) {
          setUser(JSON.parse(cachedData));
          setLoading(false);
          return;
        }

        const response = await fetch(`${API_URL}/auth/me`, {
        headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (response.ok) {
          const data = await response.json();
          setUser(data);
          // Update cache
          localStorage.setItem(cacheKey, JSON.stringify(data));
          localStorage.setItem(cacheTimeKey, now.toString());
        }
      } catch (error) {
        console.error('Error loading profile:', error);
      } finally {
        setLoading(false);
    }
    };

    loadProfile();
  }, []);

  return (
    <Container>
      <Header>Profile</Header>
      <Card>
        {loading ? (
          <p style={{ color: '#9ca3af', textAlign: 'center' }}>Loading profile...</p>
        ) : user ? (
          <>
            <Field>
              <label>Username</label>
              <p>{user.username}</p>
            </Field>
            <Field>
              <label>Email</label>
              <p>{user.email}</p>
            </Field>
            <Field>
              <label>Account Status</label>
              <p>{user.is_active ? 'Active' : 'Inactive'}</p>
            </Field>
            <Field>
              <label>Member Since</label>
              <p>{new Date(user.created_at).toLocaleDateString()}</p>
            </Field>
          </>
        ) : (
          <p style={{ color: '#ef4444' }}>Failed to load profile</p>
        )}
      </Card>
    </Container>
  );
};

export default ProfilePage;

