import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import styled, { createGlobalStyle } from 'styled-components';
import { HiSparkles } from 'react-icons/hi2';
import { FiLock } from 'react-icons/fi';
import { RiRocketLine } from 'react-icons/ri';
import { IoAnalyticsSharp } from 'react-icons/io5';
import { BsCheckCircle } from 'react-icons/bs';
import { BiNetworkChart } from 'react-icons/bi';
import { TbTerminal2, TbMessage } from 'react-icons/tb';
import { FaArrowDown, FaCrown, FaCheckCircle } from 'react-icons/fa';

const GlobalStyle = createGlobalStyle`
  * {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
  }
`;

const PageContainer = styled.div`
  min-height: 100vh;
  background: #000000;
  color: #ffffff;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif;
  position: relative;
  
  &::before {
    content: '';
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: radial-gradient(circle at 50% 50%, rgba(16, 185, 129, 0.1) 0%, transparent 50%);
    pointer-events: none;
  }
`;

const NavBar = styled.nav`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 60px;
  background: rgba(0, 0, 0, 0.8);
  backdrop-filter: blur(10px);
  border-bottom: 1px solid rgba(16, 185, 129, 0.2);
  position: relative;
  z-index: 10;
`;

const Logo = styled.h1`
  font-size: 24px;
  font-weight: 700;
  background: linear-gradient(135deg, #10b981 0%, #34d399 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
`;

const NavLinks = styled.div`
  display: flex;
  gap: 30px;
  align-items: center;
`;

const NavLink = styled(Link)`
  color: #9ca3af;
  text-decoration: none;
  font-size: 16px;
  font-weight: 500;
  transition: color 0.3s ease;

  &:hover {
    color: #10b981;
  }
`;

const NavAnchor = styled.a`
  color: #9ca3af;
  text-decoration: none;
  font-size: 16px;
  font-weight: 500;
  transition: color 0.3s ease;
  cursor: pointer;

  &:hover {
    color: #10b981;
  }
`;

const GetStartedButton = styled(Link)`
  padding: 12px 28px;
  background: #10b981;
  color: #000000;
  text-decoration: none;
  border-radius: 8px;
  font-weight: 600;
  transition: all 0.3s ease;

  &:hover {
    background: #34d399;
    transform: translateY(-2px);
    box-shadow: 0 10px 30px rgba(16, 185, 129, 0.4);
  }
`;

const HeroSection = styled.section`
  max-width: 1200px;
  margin: 0 auto;
  padding: 100px 40px;
  text-align: center;
`;

const HeroTitle = styled.h1`
  font-size: 56px;
  font-weight: 800;
  line-height: 1.2;
  margin-bottom: 24px;

  @media (max-width: 768px) {
    font-size: 36px;
  }
`;

const GradientText = styled.span`
  background: linear-gradient(135deg, #10b981 0%, #34d399 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
`;

const HeroSubtitle = styled.p`
  font-size: 20px;
  color: #9ca3af;
  max-width: 700px;
  margin: 0 auto 40px;
  line-height: 1.6;

  @media (max-width: 768px) {
    font-size: 16px;
  }
`;

const CTAButton = styled.button`
  padding: 18px 40px;
  font-size: 18px;
  font-weight: 600;
  background: #10b981;
  color: #000000;
  border: none;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.3s ease;

  &:hover {
    background: #34d399;
    transform: translateY(-3px);
    box-shadow: 0 15px 40px rgba(16, 185, 129, 0.5);
  }

  &:active {
    transform: translateY(-1px);
  }
`;

const DemoSection = styled.section`
  max-width: 900px;
  margin: 60px auto;
  padding: 0 40px;
`;

const DemoCard = styled.div`
  background: rgba(17, 24, 39, 0.8);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(16, 185, 129, 0.2);
  border-radius: 16px;
  padding: 40px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
  position: relative;
  z-index: 1;
`;

const DemoTitle = styled.h3`
  font-size: 24px;
  margin-bottom: 20px;
  color: #ffffff;
`;

const CommandExample = styled.div`
  background: #000000;
  border: 1px solid rgba(16, 185, 129, 0.3);
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 16px;
`;

const CommandLabel = styled.div`
  font-size: 14px;
  color: #10b981;
  font-weight: 600;
  margin-bottom: 8px;
`;

const CommandText = styled.div`
  font-family: 'Monaco', 'Courier New', monospace;
  font-size: 16px;
  color: #ffffff;
`;

const ArrowIcon = styled.div`
  text-align: center;
  font-size: 24px;
  color: #10b981;
  margin: 10px 0;
  display: flex;
  align-items: center;
  justify-content: center;
  
  svg {
    width: 24px;
    height: 24px;
  }
`;

const FeaturesSection = styled.section`
  max-width: 1200px;
  margin: 100px auto;
  padding: 0 40px;
`;

const SectionTitle = styled.h2`
  font-size: 42px;
  font-weight: 700;
  text-align: center;
  margin-bottom: 60px;
`;

const FeaturesGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 40px;
`;

const FeatureCard = styled.div`
  background: rgba(17, 24, 39, 0.6);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(16, 185, 129, 0.2);
  border-radius: 16px;
  padding: 40px;
  transition: all 0.3s ease;
  position: relative;
  z-index: 1;

  &:hover {
    border-color: rgba(16, 185, 129, 0.5);
    box-shadow: 0 10px 40px rgba(16, 185, 129, 0.2);
    transform: translateY(-5px);
  }
`;

const FeatureIcon = styled.div`
  font-size: 48px;
  margin-bottom: 20px;
  color: #10b981;
  display: flex;
  align-items: center;
  justify-content: center;
  
  svg {
    width: 48px;
    height: 48px;
  }
`;

const FeatureTitle = styled.h3`
  font-size: 22px;
  font-weight: 600;
  margin-bottom: 12px;
  color: #ffffff;
`;

const FeatureDescription = styled.p`
  font-size: 16px;
  color: #9ca3af;
  line-height: 1.6;
`;

const TechStackSection = styled.section`
  max-width: 1200px;
  margin: 100px auto;
  padding: 60px 40px;
  background: rgba(17, 24, 39, 0.4);
  border: 1px solid rgba(16, 185, 129, 0.1);
  border-radius: 16px;
  text-align: center;
  position: relative;
  z-index: 1;
`;

const TechGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 30px;
  margin-top: 40px;
`;

const TechItem = styled.div`
  padding: 20px;
  background: rgba(0, 0, 0, 0.6);
  border: 1px solid rgba(16, 185, 129, 0.2);
  border-radius: 12px;
  transition: all 0.3s ease;

  &:hover {
    border-color: rgba(16, 185, 129, 0.5);
    transform: translateY(-2px);
  }
`;

const TechName = styled.div`
  font-size: 18px;
  font-weight: 600;
  color: #10b981;
  margin-bottom: 8px;
`;

const TechDescription = styled.div`
  font-size: 14px;
  color: #9ca3af;
`;

const PricingSection = styled.section`
  max-width: 1200px;
  margin: 100px auto;
  padding: 0 40px;
`;

const PricingGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
  gap: 40px;
  margin-top: 60px;
`;

const PriceCard = styled.div<{ $featured?: boolean }>`
  background: ${props => props.$featured 
    ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.1), rgba(59, 130, 246, 0.1))' 
    : 'rgba(17, 24, 39, 0.6)'};
  backdrop-filter: blur(10px);
  border: 2px solid ${props => props.$featured ? '#10b981' : 'rgba(16, 185, 129, 0.2)'};
  border-radius: 16px;
  padding: 40px;
  transition: all 0.3s ease;
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;

  ${props => props.$featured && `
    transform: scale(1.05);
    box-shadow: 0 20px 60px rgba(16, 185, 129, 0.3);
  `}

  &:hover {
    transform: ${props => props.$featured ? 'scale(1.08)' : 'scale(1.03)'};
    border-color: #10b981;
    box-shadow: 0 15px 50px rgba(16, 185, 129, 0.25);
  }
`;

const PriceBadge = styled.div`
  position: absolute;
  top: -12px;
  right: 20px;
  background: #10b981;
  color: #000000;
  padding: 6px 16px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
`;

const PriceTier = styled.h3`
  font-size: 28px;
  font-weight: 700;
  margin-bottom: 12px;
  color: #ffffff;
`;

const PriceAmount = styled.div`
  font-size: 48px;
  font-weight: 700;
  color: #10b981;
  margin-bottom: 8px;
  
  span {
    font-size: 20px;
    color: #9ca3af;
    font-weight: 500;
  }
`;

const PriceDescription = styled.p`
  color: #9ca3af;
  font-size: 16px;
  margin-bottom: 30px;
  min-height: 48px;
`;

const PriceFeatures = styled.ul`
  list-style: none;
  margin-bottom: 30px;
  flex-grow: 1;
`;

const PriceFeature = styled.li`
  display: flex;
  align-items: flex-start;
  gap: 12px;
  color: #e5e7eb;
  font-size: 16px;
  margin-bottom: 14px;
  
  svg {
    color: #10b981;
    font-size: 20px;
    margin-top: 2px;
    flex-shrink: 0;
  }
`;

const PriceButton = styled.button<{ $primary?: boolean }>`
  width: 100%;
  padding: 16px;
  background: ${props => props.$primary ? '#10b981' : 'rgba(16, 185, 129, 0.1)'};
  color: ${props => props.$primary ? '#000000' : '#10b981'};
  border: 2px solid ${props => props.$primary ? '#10b981' : 'rgba(16, 185, 129, 0.3)'};
  border-radius: 10px;
  font-size: 18px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;

  &:hover {
    background: ${props => props.$primary ? '#34d399' : 'rgba(16, 185, 129, 0.2)'};
    transform: translateY(-2px);
    box-shadow: 0 8px 20px rgba(16, 185, 129, 0.3);
  }

  &:active {
    transform: translateY(0);
  }
`;

const Footer = styled.footer`
  text-align: center;
  padding: 60px 40px 40px;
  color: #6b7280;
  font-size: 14px;
  position: relative;
  z-index: 1;
`;

const FooterLinks = styled.div`
  display: flex;
  justify-content: center;
  gap: 30px;
  margin-bottom: 20px;
`;

const FooterLink = styled.a`
  color: #9ca3af;
  text-decoration: none;
  transition: color 0.3s ease;

  &:hover {
    color: #10b981;
  }
`;

const HomePage: React.FC = () => {
  // Hooks
  const navigate = useNavigate();

  // Event handlers
  const handleGetStarted = () => {
    navigate('/signup');
  };

  // Return JSX
  return (
    <>
      <GlobalStyle />
      <PageContainer>
        {/* Navigation */}
        <NavBar>
          <Logo>Network AI Agent</Logo>
          <NavLinks>
            <NavAnchor href="#pricing">Pricing</NavAnchor>
            <NavLink to="/login">Login</NavLink>
            <GetStartedButton to="/signup">Get Started →</GetStartedButton>
          </NavLinks>
        </NavBar>

        {/* Hero Section */}
        <HeroSection>
          <HeroTitle>
            Talk to <GradientText>Any Infrastructure</GradientText>
          </HeroTitle>
          <HeroSubtitle>
            Manage servers, VMs, clusters, and containers with natural language. Works with cloud servers, web infrastructure, databases, HPC clusters, and any SSH-accessible system.
          </HeroSubtitle>
          <CTAButton onClick={handleGetStarted}>
            Start Controlling Your Infrastructure →
          </CTAButton>
        </HeroSection>

        {/* Demo Section */}
        <DemoSection>
          <DemoCard>
            <DemoTitle>See It In Action</DemoTitle>
            <CommandExample>
              <CommandLabel><TbMessage style={{ display: 'inline', marginRight: '8px' }} /> You say:</CommandLabel>
              <CommandText>"Show me disk usage on the VM"</CommandText>
            </CommandExample>
            <ArrowIcon><FaArrowDown /></ArrowIcon>
            <CommandExample>
              <CommandLabel><HiSparkles style={{ display: 'inline', marginRight: '8px' }} /> Claude translates to:</CommandLabel>
              <CommandText>$ df -h</CommandText>
            </CommandExample>
            <ArrowIcon><FaArrowDown /></ArrowIcon>
            <CommandExample>
              <CommandLabel><TbTerminal2 style={{ display: 'inline', marginRight: '8px' }} /> Output:</CommandLabel>
              <CommandText>
                Filesystem      Size  Used Avail Use% Mounted on<br />
                /dev/sda1        20G  8.5G   11G  45% /
              </CommandText>
            </CommandExample>
          </DemoCard>
        </DemoSection>

        {/* Features Section */}
        <FeaturesSection>
          <SectionTitle>
            <GradientText>Powerful Features</GradientText>
          </SectionTitle>
          <FeaturesGrid>
            <FeatureCard>
              <FeatureIcon><HiSparkles /></FeatureIcon>
              <FeatureTitle>AI-Powered Translation</FeatureTitle>
              <FeatureDescription>
                Claude AI understands your natural language and converts it into precise,
                safe bash commands for your VM.
              </FeatureDescription>
            </FeatureCard>

            <FeatureCard>
              <FeatureIcon><FiLock /></FeatureIcon>
              <FeatureTitle>Secure SSH Connection</FeatureTitle>
              <FeatureDescription>
                All commands are executed via secure SSH protocol with support for both
                password and key-based authentication.
              </FeatureDescription>
            </FeatureCard>

            <FeatureCard>
              <FeatureIcon><RiRocketLine /></FeatureIcon>
              <FeatureTitle>Real-Time Execution</FeatureTitle>
              <FeatureDescription>
                Get instant feedback from your Azure VM with formatted output displayed
                directly in the chat interface.
              </FeatureDescription>
            </FeatureCard>

            <FeatureCard>
              <FeatureIcon><IoAnalyticsSharp /></FeatureIcon>
              <FeatureTitle>System Monitoring</FeatureTitle>
              <FeatureDescription>
                Check disk usage, memory, processes, network connections, and more with
                simple natural language commands.
              </FeatureDescription>
            </FeatureCard>

            <FeatureCard>
              <FeatureIcon><BsCheckCircle /></FeatureIcon>
              <FeatureTitle>Smart & Safe</FeatureTitle>
              <FeatureDescription>
                AI prioritizes read-only commands when possible and validates requests
                before execution for maximum safety.
              </FeatureDescription>
            </FeatureCard>

            <FeatureCard>
              <FeatureIcon><BiNetworkChart /></FeatureIcon>
              <FeatureTitle>Network Automation</FeatureTitle>
              <FeatureDescription>
                Perfect for computer networks education - demonstrates client-server
                architecture, SSH protocol, and AI integration.
              </FeatureDescription>
            </FeatureCard>
          </FeaturesGrid>
        </FeaturesSection>

        {/* Pricing Section */}
        <PricingSection id="pricing">
          <SectionTitle>
            <GradientText>Simple, Transparent Pricing</GradientText>
          </SectionTitle>
          
          <PricingGrid>
            {/* Free Tier */}
            <PriceCard>
              <PriceTier>Free</PriceTier>
              <PriceAmount>$0<span>/month</span></PriceAmount>
              <PriceDescription>Perfect for trying out the agent</PriceDescription>
              <PriceFeatures>
                <PriceFeature>
                  <FaCheckCircle /> 1 VM only
                </PriceFeature>
                <PriceFeature>
                  <FaCheckCircle /> 50 commands per month
                </PriceFeature>
                <PriceFeature>
                  <FaCheckCircle /> Basic support
                </PriceFeature>
                <PriceFeature>
                  <FaCheckCircle /> Command history (limited)
                </PriceFeature>
              </PriceFeatures>
              <PriceButton onClick={handleGetStarted}>
                Get Started Free
              </PriceButton>
            </PriceCard>

            {/* Pro Tier (Featured) */}
            <PriceCard $featured>
              <PriceBadge>MOST POPULAR</PriceBadge>
              <PriceTier>Pro</PriceTier>
              <PriceAmount>$49<span>/month</span></PriceAmount>
              <PriceDescription>For solo devs and small teams</PriceDescription>
              <PriceFeatures>
                <PriceFeature>
                  <FaCheckCircle /> Up to 10 VMs
                </PriceFeature>
                <PriceFeature>
                  <FaCheckCircle /> Unlimited commands
                </PriceFeature>
                <PriceFeature>
                  <FaCheckCircle /> Email support
                </PriceFeature>
                <PriceFeature>
                  <FaCheckCircle /> Full command history
                </PriceFeature>
                <PriceFeature>
                  <FaCheckCircle /> Priority AI processing
                </PriceFeature>
              </PriceFeatures>
              <PriceButton $primary onClick={handleGetStarted}>
                Start Pro Trial →
              </PriceButton>
            </PriceCard>

            {/* Team Tier */}
            <PriceCard>
              <PriceTier>Team</PriceTier>
              <PriceAmount>$149<span>/month</span></PriceAmount>
              <PriceDescription>For growing teams and businesses</PriceDescription>
              <PriceFeatures>
                <PriceFeature>
                  <FaCheckCircle /> Up to 50 VMs
                </PriceFeature>
                <PriceFeature>
                  <FaCheckCircle /> Everything in Pro
                </PriceFeature>
                <PriceFeature>
                  <FaCheckCircle /> Team collaboration
                </PriceFeature>
                <PriceFeature>
                  <FaCheckCircle /> Shared chat history
                </PriceFeature>
                <PriceFeature>
                  <FaCheckCircle /> Slack integration
                </PriceFeature>
                <PriceFeature>
                  <FaCheckCircle /> Priority support
                </PriceFeature>
              </PriceFeatures>
              <PriceButton onClick={handleGetStarted}>
                Contact Sales
              </PriceButton>
            </PriceCard>
          </PricingGrid>
        </PricingSection>

        {/* Tech Stack Section */}
        <TechStackSection>
          <SectionTitle>Built With Modern Technology</SectionTitle>
          <TechGrid>
            <TechItem>
              <TechName>React + TypeScript</TechName>
              <TechDescription>Frontend</TechDescription>
            </TechItem>
            <TechItem>
              <TechName>FastAPI</TechName>
              <TechDescription>Backend API</TechDescription>
            </TechItem>
            <TechItem>
              <TechName>Claude AI</TechName>
              <TechDescription>NLP Translation</TechDescription>
            </TechItem>
            <TechItem>
              <TechName>Paramiko</TechName>
              <TechDescription>SSH Protocol</TechDescription>
            </TechItem>
            <TechItem>
              <TechName>Azure VM</TechName>
              <TechDescription>Cloud Infrastructure</TechDescription>
            </TechItem>
          </TechGrid>
        </TechStackSection>

        {/* Footer */}
        <Footer>
          <FooterLinks>
            <FooterLink href="https://github.com" target="_blank">GitHub</FooterLink>
            <FooterLink href="https://docs.anthropic.com" target="_blank">Claude Docs</FooterLink>
            <FooterLink href="https://azure.microsoft.com" target="_blank">Azure</FooterLink>
          </FooterLinks>
          <div>© 2024 Network AI Agent. Built for Computer Networks Education.</div>
        </Footer>
      </PageContainer>
    </>
  );
};

export default HomePage;

