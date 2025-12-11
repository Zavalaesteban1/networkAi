import React, { useEffect, useState } from 'react';
import styled from 'styled-components';
import { useNavigate } from 'react-router-dom';
import { API_URL } from '../config';
import { FaCrown, FaUsers, FaStar, FaArrowUp } from 'react-icons/fa';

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
  margin-bottom: 24px;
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

const Button = styled.button`
  background: linear-gradient(135deg, #10b981, #3b82f6);
  color: white;
  border: none;
  padding: 12px 24px;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
  margin-right: 12px;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(16, 185, 129, 0.4);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    transform: none;
  }
`;

const SecondaryButton = styled(Button)`
  background: rgba(55, 65, 81, 0.8);
  &:hover {
    background: rgba(75, 85, 101, 0.9);
  }
`;

const UsageBar = styled.div<{ percentage: number }>`
  width: 100%;
  height: 8px;
  background: rgba(55, 65, 81, 0.5);
  border-radius: 4px;
  overflow: hidden;
  margin-top: 8px;

  &::after {
    content: '';
    display: block;
    height: 100%;
    width: ${props => props.percentage}%;
    background: ${props => props.percentage > 80 ? '#ef4444' : '#10b981'};
    transition: width 0.3s;
  }
`;

const TierBadge = styled.div<{ tier: string }>`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  border-radius: 20px;
  font-weight: 600;
  font-size: 14px;
  background: ${props => {
    switch (props.tier) {
      case 'pro': return 'linear-gradient(135deg, #10b981, #3b82f6)';
      case 'team': return 'linear-gradient(135deg, #f59e0b, #ef4444)';
      default: return 'rgba(55, 65, 81, 0.8)';
    }
  }};
`;

const ProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);
  const [subscription, setSubscription] = useState<any>(null);
  const [usage, setUsage] = useState<any>(null);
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
        } else {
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
        }

        // Load subscription info (always fresh, don't cache)
        const subResponse = await fetch(`${API_URL}/subscription`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (subResponse.ok) {
          const subData = await subResponse.json();
          setSubscription(subData);
        }

        // Load usage info
        const usageResponse = await fetch(`${API_URL}/subscription/usage`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (usageResponse.ok) {
          const usageData = await usageResponse.json();
          setUsage(usageData);
        }
      } catch (error) {
        console.error('Error loading profile:', error);
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, []);

  const getTierIcon = (tier: string) => {
    switch (tier) {
      case 'pro': return <FaCrown />;
      case 'team': return <FaUsers />;
      default: return <FaStar />;
    }
  };

  const handleManageSubscription = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const response = await fetch(`${API_URL}/subscription/portal`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        window.location.href = data.url;
      }
    } catch (error) {
      console.error('Error creating portal session:', error);
      alert('Failed to open subscription management. Please try again.');
    }
  };

  const handleUpgrade = () => {
    navigate('/dashboard/pricing');
  };

  return (
    <Container>
      <Header>Profile</Header>
      
      {/* User Info Card */}
      <Card>
        <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '24px', color: '#10b981' }}>
          Account Information
        </h2>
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

      {/* Subscription Card */}
      {subscription && (
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
            <h2 style={{ fontSize: '24px', fontWeight: 700, color: '#10b981' }}>
              Subscription
            </h2>
            <TierBadge tier={subscription.tier}>
              {getTierIcon(subscription.tier)}
              {subscription.tier.toUpperCase()}
            </TierBadge>
          </div>

          <Field>
            <label>Plan Details</label>
            <p>
              {subscription.limits.max_vms} VMs • {' '}
              {subscription.limits.max_commands === -1 ? 'Unlimited' : subscription.limits.max_commands} Commands/month
            </p>
          </Field>

          {usage && (
            <Field>
              <label>Usage This Month</label>
              <p>
                {usage.commands_used} {usage.commands_limit === -1 ? '' : `/ ${usage.commands_limit}`} commands used
                {usage.commands_limit !== -1 && ` (${usage.percentage_used.toFixed(1)}%)`}
              </p>
              {usage.commands_limit !== -1 && (
                <UsageBar percentage={usage.percentage_used} />
              )}
            </Field>
          )}

          {subscription.current_period_end && (
            <Field>
              <label>Billing Period</label>
              <p>
                Renews on {new Date(subscription.current_period_end).toLocaleDateString()}
              </p>
            </Field>
          )}

          <div style={{ marginTop: '24px', display: 'flex', gap: '12px' }}>
            {subscription.tier === 'free' ? (
              <Button onClick={handleUpgrade}>
                <FaArrowUp style={{ marginRight: '8px', display: 'inline' }} />
                Upgrade Plan
              </Button>
            ) : (
              <SecondaryButton onClick={handleManageSubscription}>
                Manage Subscription
              </SecondaryButton>
            )}
            {subscription.tier !== 'team' && (
              <Button onClick={handleUpgrade}>
                View All Plans
              </Button>
            )}
          </div>

          {usage && !usage.can_execute && (
            <div style={{ 
              marginTop: '20px', 
              padding: '16px', 
              background: 'rgba(239, 68, 68, 0.1)', 
              border: '1px solid #ef4444',
              borderRadius: '8px',
              color: '#fca5a5'
            }}>
              ⚠️ You've reached your monthly command limit. Upgrade to continue using the service.
            </div>
          )}
        </Card>
      )}
    </Container>
  );
};

export default ProfilePage;

