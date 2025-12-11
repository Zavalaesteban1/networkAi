import React, { useEffect, useState } from 'react';
import styled from 'styled-components';
import { FiMessageSquare, FiServer, FiActivity } from 'react-icons/fi';
import { FaCrown, FaUsers, FaStar } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import { API_URL } from '../config';

const Container = styled.div`
  padding: 40px;
  color: white;
`;

const Header = styled.div`
  margin-bottom: 40px;

  h1 {
    font-size: 36px;
    font-weight: 700;
    margin-bottom: 8px;
  }

  p {
    color: #9ca3af;
    font-size: 18px;
  }
`;

const StatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 24px;
  margin-bottom: 40px;
`;

const StatCard = styled.div`
  background: rgba(17, 24, 39, 0.6);
  border: 1px solid rgba(16, 185, 129, 0.2);
  border-radius: 12px;
  padding: 24px;
  transition: all 0.3s ease;

  &:hover {
    border-color: rgba(16, 185, 129, 0.5);
    transform: translateY(-2px);
  }
`;

const StatIcon = styled.div`
  width: 48px;
  height: 48px;
  background: rgba(16, 185, 129, 0.1);
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 16px;
  color: #10b981;

  svg {
    font-size: 24px;
  }
`;

const StatValue = styled.div`
  font-size: 32px;
  font-weight: 700;
  color: #10b981;
  margin-bottom: 8px;
`;

const StatLabel = styled.div`
  color: #9ca3af;
  font-size: 14px;
`;

const QuickActions = styled.div`
  h2 {
    font-size: 24px;
    font-weight: 600;
    margin-bottom: 20px;
  }
`;

const ActionsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
`;

const ActionCard = styled.a`
  background: rgba(17, 24, 39, 0.6);
  border: 1px solid rgba(16, 185, 129, 0.2);
  border-radius: 12px;
  padding: 20px;
  text-decoration: none;
  color: white;
  transition: all 0.3s ease;
  cursor: pointer;

  &:hover {
    border-color: #10b981;
    background: rgba(16, 185, 129, 0.1);
  }

  h3 {
    font-size: 16px;
    font-weight: 600;
    margin-bottom: 4px;
  }

  p {
    color: #9ca3af;
    font-size: 14px;
  }
`;

const RecentActivitySection = styled.div`
  margin-top: 40px;

  h2 {
    font-size: 24px;
    font-weight: 600;
    margin-bottom: 20px;
  }
`;

const ActivityList = styled.div`
  background: rgba(17, 24, 39, 0.6);
  border: 1px solid rgba(16, 185, 129, 0.2);
  border-radius: 12px;
  overflow: hidden;
`;

const ActivityItem = styled.div`
  padding: 16px 20px;
  border-bottom: 1px solid rgba(16, 185, 129, 0.1);
  
  &:last-child {
    border-bottom: none;
  }

  &:hover {
    background: rgba(16, 185, 129, 0.05);
  }
`;

const ActivityCommand = styled.div`
  color: #10b981;
  font-size: 14px;
  font-family: 'Courier New', monospace;
  margin-bottom: 4px;
`;

const ActivityTime = styled.div`
  color: #9ca3af;
  font-size: 12px;
`;

const EmptyState = styled.div`
  padding: 40px;
  text-align: center;
  color: #9ca3af;
`;

interface RecentActivity {
  command: string;
  timestamp: string;
}

const DashboardHome: React.FC = () => {
  const navigate = useNavigate();
  const [username, setUsername] = useState('User');
  const [stats, setStats] = useState({
    total_commands: 0,
    total_sessions: 0,
    successful_commands: 0,
    failed_commands: 0,
    success_rate: 0,
    system_status: 'Loading...',
    recent_activity: [] as RecentActivity[]
  });
  const [subscription, setSubscription] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
    const token = localStorage.getItem('token');
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        // Check cache first (30 second cache)
        const cacheKey = 'dashboard_cache';
        const cacheTimeKey = 'dashboard_cache_time';
        const cacheTime = localStorage.getItem(cacheTimeKey);
        const cachedData = localStorage.getItem(cacheKey);
        
        const now = Date.now();
        const isCacheValid = cacheTime && cachedData && (now - parseInt(cacheTime)) < 30000;
        
        if (isCacheValid) {
          const cached = JSON.parse(cachedData);
          setUsername(cached.username);
          setStats(cached.stats);
          setLoading(false);
          return;
        }

        // Fetch all data in parallel
        const headers = { 'Authorization': `Bearer ${token}` };
        const [userRes, statsRes, subRes] = await Promise.all([
          fetch(`${API_URL}/auth/me`, { headers }),
          fetch(`${API_URL}/stats`, { headers }),
          fetch(`${API_URL}/subscription`, { headers })
        ]);

        const [userData, statsData, subData] = await Promise.all([
          userRes.json(),
          statsRes.json(),
          subRes.json()
        ]);

        setUsername(userData.username);
        setStats(statsData);
        setSubscription(subData);

        // Update cache
        localStorage.setItem(cacheKey, JSON.stringify({
          username: userData.username,
          stats: statsData
        }));
        localStorage.setItem(cacheTimeKey, now.toString());
        
      } catch (error) {
        console.error('Error loading dashboard data:', error);
      } finally {
        setLoading(false);
    }
    };

    loadData();
  }, []);

  if (loading) {
    return (
      <Container>
        <div style={{ textAlign: 'center', padding: '60px 0', color: '#9ca3af' }}>
          <div style={{ fontSize: '18px' }}>Loading dashboard...</div>
        </div>
      </Container>
    );
  }

  return (
    <Container>
      <Header>
        <h1>Welcome back, {username}</h1>
        <p>Here's what's happening with your network today</p>
      </Header>

      <StatsGrid>
        <StatCard>
          <StatIcon>
            <FiMessageSquare />
          </StatIcon>
          <StatValue>{stats.total_commands}</StatValue>
          <StatLabel>Total Commands Executed</StatLabel>
        </StatCard>

        <StatCard>
          <StatIcon>
            <FiServer />
          </StatIcon>
          <StatValue>{stats.total_sessions}</StatValue>
          <StatLabel>Total Conversations</StatLabel>
        </StatCard>

        <StatCard>
          <StatIcon>
            <FiActivity />
          </StatIcon>
          <StatValue style={{ color: stats.success_rate >= 80 ? '#10b981' : stats.success_rate >= 50 ? '#f59e0b' : '#ef4444' }}>
            {stats.success_rate}%
          </StatValue>
          <StatLabel>Success Rate</StatLabel>
        </StatCard>

        <StatCard>
          <StatIcon>
            <FiActivity />
          </StatIcon>
          <StatValue>{stats.system_status}</StatValue>
          <StatLabel>System Status</StatLabel>
        </StatCard>

        {subscription && (
          <StatCard 
            style={{ cursor: 'pointer', background: subscription.tier !== 'free' ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.1), rgba(59, 130, 246, 0.1))' : undefined }}
            onClick={() => navigate('/dashboard/pricing')}
          >
            <StatIcon>
              {subscription.tier === 'team' ? <FaUsers /> : subscription.tier === 'pro' ? <FaCrown /> : <FaStar />}
            </StatIcon>
            <StatValue style={{ fontSize: '24px', textTransform: 'uppercase' }}>
              {subscription.tier}
            </StatValue>
            <StatLabel>
              {subscription.commands_used_this_month} / {subscription.limits.max_commands === -1 ? '∞' : subscription.limits.max_commands} commands
            </StatLabel>
            {subscription.tier === 'free' && (
              <div style={{ marginTop: '12px', color: '#10b981', fontSize: '12px', fontWeight: 600 }}>
                Click to upgrade →
              </div>
            )}
          </StatCard>
        )}
      </StatsGrid>

      <QuickActions>
        <h2>Quick Actions</h2>
        <ActionsGrid>
          <ActionCard href="/dashboard/agent">
            <h3>Open AI Agent</h3>
            <p>Execute commands with natural language</p>
          </ActionCard>

          <ActionCard href="/dashboard/vm-setup">
            <h3>Configure VM</h3>
            <p>Set up Azure VM connections</p>
          </ActionCard>

          <ActionCard href="/dashboard/profile">
            <h3>View Profile</h3>
            <p>Manage your account settings</p>
          </ActionCard>

          <ActionCard href="/dashboard/pricing">
            <h3>Upgrade Plan</h3>
            <p>View subscription tiers</p>
          </ActionCard>
        </ActionsGrid>
      </QuickActions>

      <RecentActivitySection>
        <h2>Recent Activity</h2>
        <ActivityList>
          {stats.recent_activity.length === 0 ? (
            <EmptyState>
              No recent activity. Start by executing a command in the AI Agent!
            </EmptyState>
          ) : (
            stats.recent_activity.map((activity, index) => (
              <ActivityItem key={index}>
                <ActivityCommand>{activity.command}</ActivityCommand>
                <ActivityTime>
                  {new Date(activity.timestamp).toLocaleString()}
                </ActivityTime>
              </ActivityItem>
            ))
          )}
        </ActivityList>
      </RecentActivitySection>
    </Container>
  );
};

export default DashboardHome;

