import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { FiPlus, FiTrash, FiCheck, FiX, FiServer, FiKey, FiLock, FiUpload, FiAlertCircle, FiEdit } from 'react-icons/fi';
import { API_URL } from '../config';

const Container = styled.div`
  padding: 40px;
  color: white;
  max-width: 1200px;
  margin: 0 auto;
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
  padding: 12px 16px;
  background: rgba(0, 0, 0, 0.4);
  border: 1px solid rgba(16, 185, 129, 0.3);
  border-radius: 8px;
  color: white;
  font-size: 15px;
  margin-bottom: 20px;
  transition: all 0.3s ease;

  &:focus {
    outline: none;
    border-color: #10b981;
    background: rgba(0, 0, 0, 0.5);
  }

  &::placeholder {
    color: #6b7280;
  }
`;

const Label = styled.label`
  display: block;
  color: #10b981;
  font-weight: 600;
  margin-bottom: 8px;
  font-size: 14px;
  display: flex;
  align-items: center;
  gap: 6px;
`;

const HelpText = styled.p`
  color: #6b7280;
  font-size: 13px;
  margin-top: -12px;
  margin-bottom: 20px;
  line-height: 1.5;
`;

const AuthMethodSelector = styled.div`
  display: flex;
  gap: 12px;
  margin-bottom: 24px;
`;

const AuthMethodButton = styled.button<{ $active: boolean }>`
  flex: 1;
  padding: 16px;
  background: ${props => props.$active ? 'rgba(16, 185, 129, 0.15)' : 'rgba(0, 0, 0, 0.3)'};
  border: 2px solid ${props => props.$active ? '#10b981' : 'rgba(16, 185, 129, 0.2)'};
  border-radius: 12px;
  color: ${props => props.$active ? '#10b981' : '#9ca3af'};
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  transition: all 0.3s ease;
  font-weight: 600;

  &:hover {
    border-color: #10b981;
    background: rgba(16, 185, 129, 0.1);
  }

  svg {
    font-size: 24px;
  }
`;

const FileUploadArea = styled.div<{ $isDragging?: boolean }>`
  border: 2px dashed ${props => props.$isDragging ? '#10b981' : 'rgba(16, 185, 129, 0.3)'};
  border-radius: 12px;
  padding: 32px;
  text-align: center;
  background: ${props => props.$isDragging ? 'rgba(16, 185, 129, 0.1)' : 'rgba(0, 0, 0, 0.3)'};
  cursor: pointer;
  transition: all 0.3s ease;
  margin-bottom: 20px;

  &:hover {
    border-color: #10b981;
    background: rgba(16, 185, 129, 0.05);
  }
`;

const FileUploadIcon = styled.div`
  font-size: 48px;
  color: #10b981;
  margin-bottom: 12px;
  display: flex;
  justify-content: center;
`;

const FileUploadText = styled.p`
  color: #9ca3af;
  font-size: 14px;
  margin-bottom: 8px;
`;

const FileName = styled.div`
  color: #10b981;
  font-weight: 600;
  font-size: 14px;
  margin-top: 12px;
  padding: 8px 16px;
  background: rgba(16, 185, 129, 0.1);
  border-radius: 8px;
  display: inline-block;
`;

const FormSection = styled.div`
  margin-bottom: 32px;
  padding-bottom: 32px;
  border-bottom: 1px solid rgba(16, 185, 129, 0.1);

  &:last-child {
    border-bottom: none;
    margin-bottom: 0;
    padding-bottom: 0;
  }
`;

const SectionTitle = styled.h3`
  font-size: 20px;
  font-weight: 600;
  color: #ffffff;
  margin-bottom: 16px;
  display: flex;
  align-items: center;
  gap: 8px;
`;

const StepIndicator = styled.div`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  background: #10b981;
  color: #000;
  border-radius: 50%;
  font-weight: 700;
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
    transform: translateY(-2px);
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
    transform: scale(1.1);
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
  cursor: pointer;
`;

const CheckboxLabel = styled.label`
  display: flex;
  align-items: center;
  color: #9ca3af;
  font-size: 14px;
  margin-bottom: 16px;
  cursor: pointer;

  &:hover {
    color: #10b981;
  }
`;

const InfoBox = styled.div`
  background: rgba(59, 130, 246, 0.1);
  border: 1px solid rgba(59, 130, 246, 0.3);
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 20px;
  display: flex;
  gap: 12px;
  align-items: flex-start;

  svg {
    color: #3b82f6;
    font-size: 20px;
    flex-shrink: 0;
    margin-top: 2px;
  }
`;

const InfoText = styled.div`
  color: #9ca3af;
  font-size: 14px;
  line-height: 1.6;

  strong {
    color: #3b82f6;
    font-weight: 600;
  }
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

type AuthMethod = 'password' | 'ssh_key';

const VMSetupPage: React.FC = () => {
  const [vms, setVms] = useState<VM[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [authMethod, setAuthMethod] = useState<AuthMethod>('password');
  const [sshKeyFile, setSshKeyFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [editingVMId, setEditingVMId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    host: '',
    port: 22,
    username: '',
    password: '',
    ssh_key: '',
    is_default: false
  });

  useEffect(() => {
    loadVMs();
  }, []);

  const loadVMs = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;

      const response = await fetch(`${API_URL}/vms`, {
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

  const handleFileUpload = async (file: File) => {
    if (!file.name.endsWith('.pem') && !file.name.endsWith('.key')) {
      alert('Please upload a .pem or .key file');
      return;
    }

    try {
      const text = await file.text();
      setSshKeyFile(file);
      setFormData({ ...formData, ssh_key: text, password: '' });
    } catch (error) {
      console.error('Error reading file:', error);
      alert('Failed to read SSH key file');
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileUpload(files[0]);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileUpload(files[0]);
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

      // Validate based on auth method (only for new VMs, editing can keep existing auth)
      if (!editingVMId) {
        if (authMethod === 'password' && !formData.password) {
          alert('Please enter a password');
          setLoading(false);
          return;
        }

        if (authMethod === 'ssh_key' && !formData.ssh_key) {
          alert('Please upload an SSH key file');
          setLoading(false);
          return;
        }
      }

      // Prepare request body based on auth method
      const requestBody = {
        name: formData.name,
        host: formData.host,
        port: formData.port,
        username: formData.username,
        is_default: formData.is_default,
        password: authMethod === 'password' ? formData.password : null,
        ssh_key: authMethod === 'ssh_key' ? formData.ssh_key : null
      };

      const url = editingVMId ? `${API_URL}/vms/${editingVMId}` : `${API_URL}/vms`;
      const method = editingVMId ? 'PATCH' : 'POST';

      const response = await fetch(url, {
        method: method,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody)
      });

      if (response.ok) {
        alert(editingVMId ? 'VM updated successfully!' : 'VM added successfully!');
        setFormData({
          name: '',
          host: '',
          port: 22,
          username: '',
          password: '',
          ssh_key: '',
          is_default: false
        });
        setSshKeyFile(null);
        setAuthMethod('password');
        setShowAddForm(false);
        setEditingVMId(null);
        loadVMs();
      } else {
        const error = await response.json();
        alert(`Failed to ${editingVMId ? 'update' : 'add'} VM: ${error.detail || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Error saving VM:', error);
      alert('Failed to save VM. Please check your network connection.');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (vm: VM) => {
    setEditingVMId(vm.id);
    setFormData({
      name: vm.name,
      host: vm.host,
      port: vm.port,
      username: vm.username,
      password: '',
      ssh_key: '',
      is_default: vm.is_default
    });
    // Default to password auth when editing (user can switch to SSH key)
    setAuthMethod('password');
    setSshKeyFile(null);
    setShowAddForm(true);
  };

  const handleDelete = async (vmId: number) => {
    if (!window.confirm('Are you sure you want to delete this VM?')) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/vms/${vmId}`, {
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
      const response = await fetch(`${API_URL}/vms/${vmId}`, {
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
          <h2 style={{ marginBottom: '8px', fontSize: '28px', fontWeight: '700' }}>
            {editingVMId ? 'Edit Virtual Machine' : 'Add New Virtual Machine'}
          </h2>
          <p style={{ color: '#6b7280', marginBottom: '32px', fontSize: '15px' }}>
            {editingVMId ? 'Update VM connection details and credentials' : 'Connect to any SSH-accessible server, VM, or local machine'}
          </p>
          
          <form onSubmit={handleSubmit}>
            {/* Step 1: Basic Information */}
            <FormSection>
              <SectionTitle>
                <StepIndicator>1</StepIndicator>
                Basic Information
              </SectionTitle>

              <Label>
                <FiServer /> VM Name
              </Label>
            <Input
              type="text"
                placeholder='e.g., "My MacBook", "Azure Production VM", "AWS Dev Server"'
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
              <HelpText>Give your VM a friendly name so you can easily identify it</HelpText>

              <Label>Host Address</Label>
            <Input
              type="text"
                placeholder="localhost, 192.168.1.100, or myserver.com"
              value={formData.host}
              onChange={(e) => setFormData({ ...formData, host: e.target.value })}
              required
            />
              <HelpText>The IP address or hostname of your server</HelpText>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '16px' }}>
                <div>
            <Label>Port</Label>
            <Input
              type="number"
              placeholder="22"
              value={formData.port}
              onChange={(e) => setFormData({ ...formData, port: parseInt(e.target.value) })}
              required
                    style={{ marginBottom: '0' }}
            />
                </div>
                <div>
            <Label>Username</Label>
            <Input
              type="text"
                    placeholder="your-username"
              value={formData.username}
              onChange={(e) => setFormData({ ...formData, username: e.target.value })}
              required
                    style={{ marginBottom: '0' }}
                  />
                </div>
              </div>
            </FormSection>

            {/* Step 2: Authentication */}
            <FormSection>
              <SectionTitle>
                <StepIndicator>2</StepIndicator>
                Authentication Method
              </SectionTitle>

              <InfoBox>
                <FiAlertCircle />
                <InfoText>
                  Choose how you want to authenticate. <strong>SSH keys (.pem files)</strong> are more secure and recommended for production environments.
                </InfoText>
              </InfoBox>

              <AuthMethodSelector>
                <AuthMethodButton
                  type="button"
                  $active={authMethod === 'password'}
                  onClick={() => {
                    setAuthMethod('password');
                    setFormData({ ...formData, ssh_key: '', password: '' });
                    setSshKeyFile(null);
                  }}
                >
                  <FiLock />
                  <div>Password</div>
                  <small style={{ fontSize: '12px', opacity: 0.7 }}>Simple & Quick</small>
                </AuthMethodButton>

                <AuthMethodButton
                  type="button"
                  $active={authMethod === 'ssh_key'}
                  onClick={() => {
                    setAuthMethod('ssh_key');
                    setFormData({ ...formData, password: '', ssh_key: '' });
                  }}
                >
                  <FiKey />
                  <div>SSH Key</div>
                  <small style={{ fontSize: '12px', opacity: 0.7 }}>More Secure</small>
                </AuthMethodButton>
              </AuthMethodSelector>

              {authMethod === 'password' ? (
                <>
                  <Label>
                    <FiLock /> Password
                  </Label>
            <Input
              type="password"
                    placeholder="Enter your SSH password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              required
            />
                  <HelpText>The password you use to SSH into this machine</HelpText>
                </>
              ) : (
                <>
                  <Label>
                    <FiKey /> SSH Private Key (.pem file)
                  </Label>
                  <input
                    type="file"
                    id="ssh-key-upload"
                    accept=".pem,.key"
                    style={{ display: 'none' }}
                    onChange={handleFileInputChange}
                  />
                  <FileUploadArea
                    $isDragging={isDragging}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => document.getElementById('ssh-key-upload')?.click()}
                  >
                    <FileUploadIcon>
                      <FiUpload />
                    </FileUploadIcon>
                    <FileUploadText>
                      <strong>Click to upload</strong> or drag and drop your .pem file here
                    </FileUploadText>
                    <p style={{ color: '#6b7280', fontSize: '12px' }}>
                      Supports .pem and .key files
                    </p>
                    {sshKeyFile && (
                      <FileName>
                        ✓ {sshKeyFile.name}
                      </FileName>
                    )}
                  </FileUploadArea>
                  <HelpText>
                    Upload your SSH private key file (e.g., my-key.pem). This file will be securely stored.
                  </HelpText>
                </>
              )}
            </FormSection>

            {/* Step 3: Options */}
            <FormSection>
              <SectionTitle>
                <StepIndicator>3</StepIndicator>
                Options
              </SectionTitle>

            <CheckboxLabel>
              <Checkbox
                type="checkbox"
                checked={formData.is_default}
                onChange={(e) => setFormData({ ...formData, is_default: e.target.checked })}
              />
                <span>Set as default VM</span>
            </CheckboxLabel>
              <HelpText style={{ marginTop: '-8px' }}>
                This VM will be automatically selected when you start a new chat session
              </HelpText>
            </FormSection>

            <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
              <Button type="submit" disabled={loading}>
                <FiCheck /> {loading ? (editingVMId ? 'Updating...' : 'Adding...') : (editingVMId ? 'Update VM' : 'Add VM')}
              </Button>
              <Button
                type="button"
                onClick={() => {
                  setShowAddForm(false);
                  setEditingVMId(null);
                  setFormData({
                    name: '',
                    host: '',
                    port: 22,
                    username: '',
                    password: '',
                    ssh_key: '',
                    is_default: false
                  });
                  setSshKeyFile(null);
                  setAuthMethod('password');
                }}
                style={{ background: 'rgba(239, 68, 68, 0.2)', color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.3)' }}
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
                  <IconButton onClick={() => handleEdit(vm)} title="Edit">
                    <FiEdit />
                  </IconButton>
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
