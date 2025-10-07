import { Tabs } from 'expo-router';
import { Chrome as Home, User, Package, ShoppingBag, ClipboardList, Users } from 'lucide-react-native';
import { useAuth } from '@/hooks/useAuth';

export default function TabLayout() {
  const { user } = useAuth();

  // Define which tabs are visible for each role
  const isAdmin = user?.role === 'admin';
  const isClient = user?.role === 'client' || !user;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#fff',
          borderTopColor: '#ddd',
        },
        tabBarActiveTintColor: '#007AFF',
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Inicio',
          tabBarIcon: ({ size, color }) => <Home size={size} color={color} />,
        }}
      />
      
      {/* Products tab - visible only to admin */}
      {isAdmin && (
        <Tabs.Screen
          name="products"
          options={{
            title: 'Productos',
            tabBarIcon: ({ size, color }) => <Package size={size} color={color} />,
          }}
        />
      )}

      <Tabs.Screen
        name="catalog"
        options={{
          title: 'Catálogo',
          tabBarIcon: ({ size, color }) => <ShoppingBag size={size} color={color} />,
        }}
      />

      <Tabs.Screen
        name="orders"
        options={{
          title: 'Órdenes',
          tabBarIcon: ({ size, color }) => <ClipboardList size={size} color={color} />,
        }}
      />

      {/* Admin Orders tab - visible only to admin and employee */}
      {(isAdmin || user?.role === 'employee') && (
        <Tabs.Screen
          name="admin/orders"
          options={{
            title: 'Admin',
            tabBarIcon: ({ size, color }) => <ClipboardList size={size} color={color} />,
          }}
        />
      )}

      {/* Users management tab - visible only to admin */}
      {isAdmin && (
        <Tabs.Screen
          name="admin/users"
          options={{
            title: 'Usuarios',
            tabBarIcon: ({ size, color }) => <Users size={size} color={color} />,
          }}
        />
      )}

      <Tabs.Screen
        name="profile"
        options={{
          title: 'Perfil',
          tabBarIcon: ({ size, color }) => <User size={size} color={color} />,
        }}
      />
    </Tabs>
  );
}