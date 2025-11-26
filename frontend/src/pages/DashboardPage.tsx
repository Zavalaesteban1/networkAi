import React, { useState, useEffect } from 'react';
import { Link, useNavigate, Outlet } from 'react-router-dom';
import styled from 'styled-components';
import { FiLogOut, FiMessageSquare, FiUser, FiHome, FiServer } from 'react-icons/fi';

const DashboardContainer = styled.div`
  display: flex;
  min-height: 100vh;
  background: #000000;
`;

const Sidebar = styled.div`
  width: 250px;
  background: rgba(17, 24, 39, 0.8);
  border-right: 1px solid rgba(16, 185, 129, 0.2);
  display: flex;
  flex-direction: column;
  position: fixed;
  height: 100vh;
  z-index: 10;
`;

const Logo = styled.div`
  padding: 24px;
  border-bottom: 1px solid rgba(16, 185, 129, 0.2);
  
  h1 {
    font-size: 20px;
    font-weight: 700;
    background: linear-gradient(135deg, #10b981 0%, #34d399 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }
`;

const NavMenu = styled.nav`
  flex: 1;
  padding: 24px 0;
`;

const NavItem = styled(Link)<{ $active?: boolean }>`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 24px;
  color: ${props => props.$active ? '#10b981' : '#9ca3af'};
  text-decoration: none;
  font-weight: 500;
  transition: all 0.3s ease;
  border-left: 3px solid ${props => props.$active ? '#10b981' : 'transparent'};
  background: ${props => props.$active ? 'rgba(16, 185, 129, 0.1)' : 'transparent'};

  &:hover {
    color: #10b981;
    background: rgba(16, 185, 129, 0.05);
  }

  svg {
    font-size: 20px;
  }
`;

const LogoutButton = styled.button`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 24px;
  margin: 24px;
  color: #ef4444;
  background: rgba(239, 68, 68, 0.1);
  border: 1px solid rgba(239, 68, 68, 0.3);
  border-radius: 8px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;

  &:hover {
    background: rgba(239, 68, 68, 0.2);
  }

  svg {
    font-size: 20px;
  }
`;

const MainContent = styled.div`
  flex: 1;
  margin-left: 250px;
  min-height: 100vh;
`;

const DashboardPage: React.FC = () => {
  const [currentPath, setCurrentPath] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    // Check if user is logged in
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }
    
    setCurrentPath(window.location.pathname);
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/');
  };

  return (
    <DashboardContainer>
      <Sidebar>
        <Logo>
          <h1>Network AI Agent</h1>
        </Logo>

        <NavMenu>
          <NavItem to="/dashboard" $active={currentPath === '/dashboard'}>
            <FiHome />
            <span>Dashboard</span>
          </NavItem>

          <NavItem to="/dashboard/agent" $active={currentPath === '/dashboard/agent'}>
            <FiMessageSquare />
            <span>AI Agent</span>
          </NavItem>

          <NavItem to="/dashboard/vm-setup" $active={currentPath === '/dashboard/vm-setup'}>
            <FiServer />
            <span>VM Setup</span>
          </NavItem>

          <NavItem to="/dashboard/profile" $active={currentPath === '/dashboard/profile'}>
            <FiUser />
            <span>Profile</span>
          </NavItem>
        </NavMenu>

        <LogoutButton onClick={handleLogout}>
          <FiLogOut />
          <span>Logout</span>
        </LogoutButton>
      </Sidebar>

      <MainContent>
        <Outlet />
      </MainContent>
    </DashboardContainer>
  );
};

export default DashboardPage;

