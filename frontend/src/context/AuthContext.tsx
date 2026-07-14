import React, { createContext, useContext, useState, useEffect } from 'react';
import { io, Socket } from 'socket.io-client';
import { authService, api } from '../services/api';

export type UserRole = 'CITIZEN' | 'OFFICER' | 'RESPONDER' | 'ADMIN';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  phone?: string;
  wardId?: number;
  departmentId?: number;
  ward?: { name: string; code: string };
  department?: { name: string; code: string };
}

export interface InAppNotification {
  id: string;
  title: string;
  message: string;
  complaintId?: string;
  isRead: boolean;
  createdAt: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  notifications: InAppNotification[];
  login: (credentials: any) => Promise<void>;
  register: (citizenData: any) => Promise<void>;
  logout: () => void;
  addLocalNotification: (title: string, message: string, complaintId?: string) => void;
  markNotificationRead: (id: string) => void;
  clearNotifications: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [notifications, setNotifications] = useState<InAppNotification[]>([]);
  const [socket, setSocket] = useState<Socket | null>(null);

  // Initialize Auth State from LocalStorage
  useEffect(() => {
    const initAuth = async () => {
      const storedToken = localStorage.getItem('smartcity_token');
      if (storedToken) {
        setToken(storedToken);
        try {
          const profileData = await authService.getProfile();
          setUser(profileData.user);
        } catch (error) {
          console.error('Session validation failed, logging out:', error);
          localStorage.removeItem('smartcity_token');
          setToken(null);
          setUser(null);
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  // Configure Socket.io listener
  useEffect(() => {
    if (!user || !token) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
      }
      return;
    }

    const socketInstance = io('http://localhost:5000', {
      transports: ['websocket', 'polling']
    });

    socketInstance.on('connect', () => {
      console.log('Socket.io connected:', socketInstance.id);
      // Join general room or role-specific rooms
      socketInstance.emit('joinRoom', `role_${user.role}`);
      if (user.role === 'CITIZEN') {
        socketInstance.emit('joinRoom', `citizen_${user.id}`);
      } else if (user.role === 'RESPONDER' && user.departmentId) {
        socketInstance.emit('joinRoom', `dept_${user.departmentId}`);
      }
    });

    // Handle new complaint alerts (for Officers and Admins)
    socketInstance.on('newComplaint', (complaint: any) => {
      if (user.role === 'OFFICER' || user.role === 'ADMIN') {
        addLocalNotification(
          '🚨 New Civic Complaint Registered',
          `"${complaint.title}" submitted in ${complaint.ward?.name || 'Ward'}. AI Severity: ${complaint.aiPrediction?.severity || 'MEDIUM'}.`,
          complaint.id
        );
      }
    });

    // Handle updates to existing complaints (for Citizens and specific responders)
    socketInstance.on('complaintUpdated', (data: any) => {
      const { id, status, complaint } = data;
      
      // Notify citizen if it belongs to them
      if (user.role === 'CITIZEN' && complaint.citizenId === user.id) {
        addLocalNotification(
          `🔔 Complaint Status Updated: ${id}`,
          `Your complaint "${complaint.title}" has moved to status: ${status}.`,
          id
        );
      }
      
      // Notify responders of reassignment
      if (user.role === 'RESPONDER' && complaint.assignedDeptId === user.departmentId) {
        addLocalNotification(
          `📋 Complaint Assigned to Your Department`,
          `Grievance "${complaint.title}" (${id}) is pending work order acceptance.`,
          id
        );
      }
    });

    setSocket(socketInstance);

    return () => {
      socketInstance.disconnect();
    };
  }, [user, token]);

  const addLocalNotification = (title: string, message: string, complaintId?: string) => {
    const newNotification: InAppNotification = {
      id: Math.random().toString(36).substr(2, 9),
      title,
      message,
      complaintId,
      isRead: false,
      createdAt: new Date().toISOString(),
    };
    setNotifications((prev) => [newNotification, ...prev]);

    // HTML5 Desktop Notification fallback
    if (Notification.permission === 'granted') {
      new Notification(title, { body: message });
    } else if (Notification.permission !== 'denied') {
      Notification.requestPermission().then((permission) => {
        if (permission === 'granted') {
          new Notification(title, { body: message });
        }
      });
    }
  };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
  };

  const clearNotifications = () => {
    setNotifications([]);
  };

  const login = async (credentials: any) => {
    setLoading(true);
    try {
      const data = await authService.login(credentials);
      localStorage.setItem('smartcity_token', data.token);
      setToken(data.token);
      setUser(data.user);
    } catch (error: any) {
      setUser(null);
      setToken(null);
      localStorage.removeItem('smartcity_token');
      throw new Error(error.response?.data?.error || 'Authentication Login Failed');
    } finally {
      setLoading(false);
    }
  };

  const register = async (citizenData: any) => {
    setLoading(true);
    try {
      const data = await authService.register(citizenData);
      localStorage.setItem('smartcity_token', data.token);
      setToken(data.token);
      setUser(data.user);
    } catch (error: any) {
      setUser(null);
      setToken(null);
      localStorage.removeItem('smartcity_token');
      throw new Error(error.response?.data?.error || 'Registration Failed');
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('smartcity_token');
    setToken(null);
    setUser(null);
    setNotifications([]);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        notifications,
        login,
        register,
        logout,
        addLocalNotification,
        markNotificationRead,
        clearNotifications,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
