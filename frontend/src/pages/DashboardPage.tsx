import React, { useState, useEffect } from 'react';
import { Link, useNavigate, Outlet } from 'react-router-dom';
import styled from 'styled-components';
import { FiLogOut, FiMessageSquare, FiUser, FiHome, FiServer } from 'react-icons/fi';
import { FaCrown } from 'react-icons/fa';
import { HiSparkles } from 'react-icons/hi2';

const DashboardContainer = styled.div`
  display: flex;
  min-height: 100vh;
  background: #000000;
`;

const Sidebar = styled.div`
  width: 96px;
  background: rgba(17, 24, 39, 0.95);
  backdrop-filter: blur(10px);
  border-right: 1px solid rgba(16, 185, 129, 0.15);
  display: flex;
  flex-direction: column;
  position: fixed;
  height: 100vh;
  z-index: 1000;
  transition: width 0.3s ease;
`;

const Logo = styled.div`
  height: 96px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-bottom: 1px solid rgba(16, 185, 129, 0.15);
  position: relative;
  margin-bottom: 8px;
  
  svg {
    font-size: 36px;
    color: #10b981;
    transition: all 0.3s ease;
  }

  &:hover svg {
    transform: scale(1.08);
    filter: drop-shadow(0 0 10px rgba(16, 185, 129, 0.5));
  }
`;

const NavMenu = styled.nav`
  flex: 1;
  padding: 12px 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
`;

const NavItemWrapper = styled.div`
  position: relative;
  width: 100%;
  display: flex;
  justify-content: center;
  padding: 4px 0;
`;

const NavItem = styled(Link)<{ $active?: boolean }>`
  width: 56px;
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: ${props => props.$active ? '#10b981' : '#9ca3af'};
  text-decoration: none;
  border-radius: 16px;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  background: ${props => props.$active ? 'rgba(16, 185, 129, 0.12)' : 'transparent'};

  &:hover {
    color: #10b981;
    background: rgba(16, 185, 129, 0.08);
    transform: scale(1.05);
  }

  &::before {
    content: '';
    position: absolute;
    left: -12px;
    width: 3px;
    height: 32px;
    background: ${props => props.$active ? '#10b981' : 'transparent'};
    border-radius: 0 3px 3px 0;
    transition: all 0.3s ease;
  }

  svg {
    font-size: 26px;
  }
`;

const Tooltip = styled.div`
  position: absolute;
  left: 88px;
  background: rgba(17, 24, 39, 0.98);
  backdrop-filter: blur(10px);
  color: #ffffff;
  padding: 10px 18px;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 500;
  white-space: nowrap;
  pointer-events: none;
  opacity: 0;
  transform: translateX(-8px);
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  border: 1px solid rgba(16, 185, 129, 0.25);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
  z-index: 1001;

  ${NavItemWrapper}:hover & {
    opacity: 1;
    transform: translateX(0);
  }
`;

const LogoutButton = styled.button`
  width: 56px;
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 20px auto 24px;
  color: #ef4444;
  background: rgba(239, 68, 68, 0.08);
  border: 1px solid rgba(239, 68, 68, 0.2);
  border-radius: 16px;
  cursor: pointer;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;

  &:hover {
    background: rgba(239, 68, 68, 0.15);
    transform: scale(1.05);
    border-color: rgba(239, 68, 68, 0.35);
  }

  svg {
    font-size: 24px;
  }
`;

const LogoutTooltip = styled.div`
  position: absolute;
  left: 88px;
  background: rgba(17, 24, 39, 0.98);
  backdrop-filter: blur(10px);
  color: #ffffff;
  padding: 10px 18px;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 500;
  white-space: nowrap;
  pointer-events: none;
  opacity: 0;
  transform: translateX(-8px);
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  border: 1px solid rgba(239, 68, 68, 0.25);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
  z-index: 1001;

  ${LogoutButton}:hover & {
    opacity: 1;
    transform: translateX(0);
  }
`;

const MainContent = styled.div`
  flex: 1;
  margin-left: 96px;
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
          <HiSparkles />
        </Logo>

        <NavMenu>
          <NavItemWrapper>
            <NavItem to="/dashboard" $active={currentPath === '/dashboard'}>
              <FiHome />
            </NavItem>
            <Tooltip>Dashboard</Tooltip>
          </NavItemWrapper>

          <NavItemWrapper>
            <NavItem to="/dashboard/agent" $active={currentPath === '/dashboard/agent'}>
              <FiMessageSquare />
            </NavItem>
            <Tooltip>AI Agent</Tooltip>
          </NavItemWrapper>

          <NavItemWrapper>
            <NavItem to="/dashboard/vm-setup" $active={currentPath === '/dashboard/vm-setup'}>
              <FiServer />
            </NavItem>
            <Tooltip>VM Setup</Tooltip>
          </NavItemWrapper>

          <NavItemWrapper>
            <NavItem to="/dashboard/profile" $active={currentPath === '/dashboard/profile'}>
              <FiUser />
            </NavItem>
            <Tooltip>Profile</Tooltip>
          </NavItemWrapper>

          <NavItemWrapper>
            <NavItem to="/dashboard/pricing" $active={currentPath === '/dashboard/pricing'}>
              <FaCrown />
            </NavItem>
            <Tooltip>Upgrade</Tooltip>
          </NavItemWrapper>
        </NavMenu>

        <LogoutButton onClick={handleLogout}>
          <FiLogOut />
          <LogoutTooltip>Logout</LogoutTooltip>
        </LogoutButton>
      </Sidebar>

      <MainContent>
        <Outlet />
      </MainContent>
    </DashboardContainer>
  );
};

export default DashboardPage;

