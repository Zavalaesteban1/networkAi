# MacBook SSH Connection Troubleshooting 🔧

## ❌ Error You're Getting:
```
SSH Error on Z Macbook: SSH connection failed to Z Macbook: 
[Errno None] Unable to connect to port 22 on 192.168.1.224
```

---

## 🔍 Common Issues & Fixes:

### **Issue 1: SSH Not Enabled on MacBook**

**Check if SSH is enabled:**
```bash
# On your MacBook, run:
sudo systemsetup -getremotelogin
```

**Should show**: `Remote Login: On`

**If it shows "Off", enable it:**
```bash
# Enable SSH
sudo systemsetup -setremotelogin on

# Or via GUI:
# System Settings → Sharing → Remote Login (turn ON)
```

---

### **Issue 2: Wrong IP Address**

**Your MacBook's IP might have changed!**

**Find your MacBook's current IP:**
```bash
# On your MacBook, run one of these:
ifconfig | grep "inet " | grep -v 127.0.0.1

# Or simpler:
ipconfig getifaddr en0  # For Wi-Fi
ipconfig getifaddr en1  # For Ethernet
```

**Common scenarios:**
- **Using localhost**: If you're running the backend ON your MacBook, use `localhost` or `127.0.0.1`
- **Using network IP**: If backend is on another machine, use your MacBook's network IP (like `192.168.1.xxx`)

---

### **Issue 3: Using the Wrong IP Type**

**If backend is running ON your MacBook:**
- ❌ Don't use: `192.168.1.224` (network IP)
- ✅ Use: `localhost` or `127.0.0.1`

**If backend is on a different machine:**
- ✅ Use: Your MacBook's actual network IP

---

## 🚀 **Quick Fix Steps:**

### **Step 1: Enable SSH on MacBook**
```bash
# On your MacBook:
sudo systemsetup -setremotelogin on
```

### **Step 2: Find Correct IP**
```bash
# On your MacBook, run:
hostname
ifconfig | grep "inet "

# You'll see something like:
# inet 127.0.0.1 netmask 0xff000000     <- localhost (loopback)
# inet 192.168.1.xxx netmask 0xffffff00  <- your network IP
```

### **Step 3: Test SSH Connection**
```bash
# From the same machine running your backend, test:
ssh YOUR_MAC_USERNAME@localhost    # If backend is on MacBook
# OR
ssh YOUR_MAC_USERNAME@192.168.1.xxx  # If backend is on different machine

# Enter your Mac password when prompted
# If you can login, SSH is working!
```

### **Step 4: Update VM Configuration**

Go to `/dashboard/vm-setup` and update your MacBook VM:

**If backend runs ON your MacBook:**
- Name: Z Macbook
- Host: **localhost** (or 127.0.0.1)
- Port: 22
- Username: your-mac-username
- Password: your-mac-password

**If backend runs on another machine:**
- Name: Z Macbook
- Host: **192.168.1.xxx** (your actual IP from Step 2)
- Port: 22
- Username: your-mac-username
- Password: your-mac-password

---

## 🔐 **Common SSH Issues:**

### **"Connection Refused"**
→ SSH is not enabled. Run: `sudo systemsetup -setremotelogin on`

### **"Unable to connect to port 22"**
→ Wrong IP address or firewall blocking

### **"Connection Timeout"**
→ IP changed or machine is off/unreachable

### **"Permission Denied"**
→ Wrong username or password

---

## ✅ **Verify It's Working:**

### **Test 1: Check SSH is Running**
```bash
# On your MacBook:
sudo launchctl list | grep ssh

# Should show:
# com.openssh.sshd
```

### **Test 2: Manual SSH Test**
```bash
# From where backend runs:
ssh -v YOUR_USERNAME@YOUR_IP

# The -v flag shows detailed connection info
# If it connects, your VM config should work!
```

---

## 🎯 **Most Likely Solution:**

Since your backend is probably running **ON your MacBook**, you should:

1. **Delete current VM** (with wrong IP)
2. **Add new VM** with these settings:
   - Host: `localhost`
   - Port: `22`
   - Username: `your-mac-username`
   - Password: `your-mac-password`

3. **Test the command again**

---

## 📝 **Quick Checklist:**

- [ ] SSH enabled on MacBook (`sudo systemsetup -getremotelogin`)
- [ ] Found correct IP (`ifconfig | grep "inet "`)
- [ ] Tested SSH manually (`ssh user@ip`)
- [ ] Updated VM in web interface
- [ ] Used `localhost` if backend is on same Mac
- [ ] Firewall allows SSH (System Settings → Firewall)

---

## 🆘 **Still Not Working?**

Run this on your MacBook:
```bash
echo "=== SSH Status ==="
sudo systemsetup -getremotelogin

echo ""
echo "=== Your IPs ==="
hostname
ifconfig | grep "inet " | grep -v "inet6"

echo ""
echo "=== SSH Process ==="
sudo launchctl list | grep ssh

echo ""
echo "=== Firewall Status ==="
sudo /usr/libexec/ApplicationFirewall/socketfilterfw --getglobalstate
```

Share the output and I can help further!

