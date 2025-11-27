import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { FiPlus, FiTrash, FiCheck, FiX, FiServer } from 'react-icons/fi';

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
  margin-bottom: 24px;
`;

const Button = styled.button`
  background: #10b981;
  color: #000;
  padding: 12px 24px;
  border: none;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.3s ease;

  &:hover {
    background: #059669;
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const Input = styled.input`
  width: 100%;
  padding: 12px;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(16, 185, 129, 0.3);
  border-radius: 8px;
  color: white;
  font-size: 14px;
  margin-bottom: 16px;

  &:focus {
    outline: none;
    border-color: #10b981;
  }
`;

const Label = styled.label`
  display: block;
  color: #10b981;
  font-weight: 600;
  margin-bottom: 8px;
  font-size: 14px;
`;

const VMList = styled.div`
  display: grid;
  gap: 16px;
`;

const VMCard = styled.div<{ isDefault?: boolean }>`
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid ${props => props.isDefault ? '#10b981' : 'rgba(16, 185, 129, 0.2)'};
  border-radius: 12px;
  padding: 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  transition: all 0.3s ease;

  &:hover {
    border-color: #10b981;
  }
`;

const VMInfo = styled.div`
  flex: 1;
`;

const VMName = styled.div`
  font-size: 18px;
  font-weight: 600;
  color: #10b981;
  margin-bottom: 8px;
  display: flex;
  align-items: center;
  gap: 8px;
`;

const VMDetails = styled.div`
  font-size: 14px;
  color: #9ca3af;
  display: flex;
  flex-direction: column;
  gap: 4px;
`;

const VMActions = styled.div`
  display: flex;
  gap: 8px;
`;

const IconButton = styled.button`
  background: rgba(16, 185, 129, 0.1);
  border: 1px solid rgba(16, 185, 129, 0.3);
  color: #10b981;
  padding: 8px;
  border-radius: 8px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s ease;

  &:hover {
    background: rgba(16, 185, 129, 0.2);
    border-color: #10b981;
  }

  &.delete {
    color: #ef4444;
    border-color: rgba(239, 68, 68, 0.3);
    background: rgba(239, 68, 68, 0.1);

    &:hover {
      background: rgba(239, 68, 68, 0.2);
      border-color: #ef4444;
    }
  }
`;

const Badge = styled.span`
  background: #10b981;
  color: #000;
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 600;
`;

const EmptyState = styled.div`
  text-align: center;
  padding: 60px 20px;
  color: #9ca3af;

  svg {
    font-size: 64px;
    margin-bottom: 16px;
    opacity: 0.3;
  }
`;

const Checkbox = styled.input`
  margin-right: 8px;
`;

const CheckboxLabel = styled.label`
  display: flex;
  align-items: center;
  color: #9ca3af;
  font-size: 14px;
  margin-bottom: 16px;
  cursor: pointer;
`;

interface VM {
  id: number;
  name: string;
  host: string;
  port: number;
  username: string;
  is_default: boolean;
  is_active: boolean;
  created_at: string;
}

const VMSetupPage: React.FC = () => {
  const [vms, setVms] = useState<VM[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    host: '',
    port: 22,
    username: '',
    password: '',
    is_default: false
  });

  useEffect(() => {
    loadVMs();
  }, []);

  const loadVMs = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;

      const response = await fetch('http://localhost:8000/vms', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        setVms(data.vms);
      }
    } catch (error) {
      console.error('Error loading VMs:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        alert('Please login first');
        return;
      }

      const response = await fetch('http://localhost:8000/vms', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        alert('VM added successfully!');
        setFormData({
          name: '',
          host: '',
          port: 22,
          username: '',
          password: '',
          is_default: false
        });
        setShowAddForm(false);
        loadVMs();
      } else {
        const error = await response.json();
        alert(`Failed to add VM: ${error.detail || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Error adding VM:', error);
      alert('Failed to add VM. Please check your network connection.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (vmId: number) => {
    if (!window.confirm('Are you sure you want to delete this VM?')) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:8000/vms/${vmId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        alert('VM deleted successfully');
        loadVMs();
      }
    } catch (error) {
      console.error('Error deleting VM:', error);
      alert('Failed to delete VM');
    }
  };

  const handleSetDefault = async (vmId: number) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:8000/vms/${vmId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ is_default: true })
      });

      if (response.ok) {
        loadVMs();
      }
    } catch (error) {
      console.error('Error setting default VM:', error);
    }
  };

  return (
    <Container>
      <Header>VM Management</Header>
      <Subtitle>Manage your server connections (Azure VMs, localhost, etc.)</Subtitle>

      {!showAddForm && (
        <Button onClick={() => setShowAddForm(true)}>
          <FiPlus /> Add New VM
        </Button>
      )}

      {showAddForm && (
        <Card>
          <h2 style={{ marginBottom: '24px', fontSize: '24px' }}>Add New VM</h2>
          <form onSubmit={handleSubmit}>
            <Label>VM Name (e.g., "Azure VM", "My MacBook")</Label>
            <Input
              type="text"
              placeholder="My MacBook"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />

            <Label>Host (IP Address or hostname)</Label>
            <Input
              type="text"
              placeholder="localhost or 52.xxx.xxx.xxx"
              value={formData.host}
              onChange={(e) => setFormData({ ...formData, host: e.target.value })}
              required
            />

            <Label>Port</Label>
            <Input
              type="number"
              placeholder="22"
              value={formData.port}
              onChange={(e) => setFormData({ ...formData, port: parseInt(e.target.value) })}
              required
            />

            <Label>Username</Label>
            <Input
              type="text"
              placeholder="azureuser or your-mac-username"
              value={formData.username}
              onChange={(e) => setFormData({ ...formData, username: e.target.value })}
              required
            />

            <Label>Password</Label>
            <Input
              type="password"
              placeholder="Enter SSH password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              required
            />

            <CheckboxLabel>
              <Checkbox
                type="checkbox"
                checked={formData.is_default}
                onChange={(e) => setFormData({ ...formData, is_default: e.target.checked })}
              />
              Set as default VM
            </CheckboxLabel>

            <div style={{ display: 'flex', gap: '12px' }}>
              <Button type="submit" disabled={loading}>
                <FiCheck /> {loading ? 'Adding...' : 'Add VM'}
              </Button>
              <Button
                type="button"
                onClick={() => setShowAddForm(false)}
                style={{ background: 'rgba(239, 68, 68, 0.2)', color: '#ef4444' }}
              >
                <FiX /> Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}
      
      <Card>
        <h2 style={{ marginBottom: '24px', fontSize: '24px' }}>Your VMs</h2>
        {vms.length === 0 ? (
          <EmptyState>
            <FiServer />
            <p style={{ fontSize: '18px', marginBottom: '8px' }}>No VMs configured yet</p>
            <p style={{ fontSize: '14px' }}>
              Add your first VM to start executing commands
            </p>
          </EmptyState>
        ) : (
          <VMList>
            {vms.map((vm) => (
              <VMCard key={vm.id} isDefault={vm.is_default}>
                <VMInfo>
                  <VMName>
                    <FiServer /> {vm.name}
                    {vm.is_default && <Badge>DEFAULT</Badge>}
                  </VMName>
                  <VMDetails>
                    <div>Host: {vm.host}:{vm.port}</div>
                    <div>Username: {vm.username}</div>
                    <div>Added: {new Date(vm.created_at).toLocaleDateString()}</div>
                  </VMDetails>
                </VMInfo>
                <VMActions>
                  {!vm.is_default && (
                    <IconButton onClick={() => handleSetDefault(vm.id)} title="Set as default">
                      <FiCheck />
                    </IconButton>
                  )}
                  <IconButton className="delete" onClick={() => handleDelete(vm.id)} title="Delete">
                    <FiTrash />
                  </IconButton>
                </VMActions>
              </VMCard>
            ))}
          </VMList>
        )}
      </Card>

      <Card style={{ background: 'rgba(16, 185, 129, 0.1)' }}>
        <h3 style={{ marginBottom: '12px', fontSize: '18px' }}>💡 Pro Tip: Use Your MacBook!</h3>
        <p style={{ color: '#9ca3af', fontSize: '14px', lineHeight: '1.6' }}>
          To test the multi-VM feature, enable SSH on your Mac:
          <br />
          <code style={{ background: 'rgba(0,0,0,0.3)', padding: '4px 8px', borderRadius: '4px', display: 'inline-block', marginTop: '8px' }}>
            System Settings → Sharing → Remote Login (turn on)
          </code>
          <br />
          Then add it here with host="localhost", port=22, and your Mac username/password!
        </p>
      </Card>
    </Container>
  );
};

export default VMSetupPage;
