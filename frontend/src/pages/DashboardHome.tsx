import React, { useEffect, useState } from 'react';
import styled from 'styled-components';
import { FiMessageSquare, FiServer, FiActivity } from 'react-icons/fi';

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

const DashboardHome: React.FC = () => {
  const [username, setUsername] = useState('User');

  useEffect(() => {
    // Fetch user data
    const token = localStorage.getItem('token');
    if (token) {
      fetch('http://localhost:8000/auth/me', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      .then(res => res.json())
      .then(data => setUsername(data.username))
      .catch(() => {});
    }
  }, []);

  return (
    <Container>
      <Header>
        <h1>Welcome back, {username}! 👋</h1>
        <p>Here's what's happening with your network today</p>
      </Header>

      <StatsGrid>
        <StatCard>
          <StatIcon>
            <FiMessageSquare />
          </StatIcon>
          <StatValue>0</StatValue>
          <StatLabel>Total Commands</StatLabel>
        </StatCard>

        <StatCard>
          <StatIcon>
            <FiServer />
          </StatIcon>
          <StatValue>0</StatValue>
          <StatLabel>Active VMs</StatLabel>
        </StatCard>

        <StatCard>
          <StatIcon>
            <FiActivity />
          </StatIcon>
          <StatValue>Online</StatValue>
          <StatLabel>System Status</StatLabel>
        </StatCard>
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
        </ActionsGrid>
      </QuickActions>
    </Container>
  );
};

export default DashboardHome;

