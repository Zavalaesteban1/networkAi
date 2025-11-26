import React from 'react';
import styled from 'styled-components';

const Container = styled.div`
  padding: 40px;
  color: white;
`;

const Header = styled.h1`
  font-size: 36px;
  font-weight: 700;
  margin-bottom: 16px;
`;

const Subtitle = styled.p`
  color: #9ca3af;
  font-size: 18px;
  margin-bottom: 32px;
`;

const Card = styled.div`
  background: rgba(17, 24, 39, 0.6);
  border: 1px solid rgba(16, 185, 129, 0.2);
  border-radius: 12px;
  padding: 32px;
  max-width: 600px;
`;

const ComingSoon = styled.div`
  text-align: center;
  padding: 40px;
  color: #10b981;
  font-size: 20px;
  font-weight: 600;
`;

const VMSetupPage: React.FC = () => {
  return (
    <Container>
      <Header>VM Setup</Header>
      <Subtitle>Configure your Azure VM connection settings</Subtitle>
      
      <Card>
        <ComingSoon>
          🚀 Coming Soon!
          <p style={{ fontSize: '16px', color: '#9ca3af', marginTop: '16px' }}>
            Configure SSH credentials, VM endpoints, and connection settings
          </p>
        </ComingSoon>
      </Card>
    </Container>
  );
};

export default VMSetupPage;

