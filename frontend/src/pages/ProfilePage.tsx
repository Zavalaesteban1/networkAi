import React, { useEffect, useState } from 'react';
import styled from 'styled-components';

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

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      fetch('http://localhost:8000/auth/me', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      .then(res => res.json())
      .then(data => setUser(data))
      .catch(() => {});
    }
  }, []);

  return (
    <Container>
      <Header>Profile</Header>
      <Card>
        {user ? (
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
          <p>Loading...</p>
        )}
      </Card>
    </Container>
  );
};

export default ProfilePage;

