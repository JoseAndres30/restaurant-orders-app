import { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, Platform, RefreshControl } from 'react-native';
import { Calendar, Filter, ChevronDown } from 'lucide-react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { useAuth } from '@/hooks/useAuth';
import { buildApiEndpoint } from '@/config/api';

interface OrderItem {
  product: {
    _id: string;
    name: string;
    price: number;
  };
  quantity: number;
  price: number;
}

interface Order {
  _id: string;
  user: {
    name: string;
    email: string;
  } | null;
  items: OrderItem[];
  total: number;
  status: 'pending' | 'processing' | 'completed' | 'cancelled';
  description?: string;
  createdAt: string;
}

type DatePickerType = 'start' | 'end';

const REFRESH_INTERVAL = 30000; // 30 seconds

export default function AdminOrdersScreen() {
  const { user, token } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [totalSales, setTotalSales] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<Order['status'] | ''>('');
  const [isFilterVisible, setIsFilterVisible] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [activeDatePicker, setActiveDatePicker] = useState<DatePickerType>('start');

  const fetchOrders = async (showLoading = true) => {
    try {
      if (showLoading) {
        setError(null);
      }
      let url = buildApiEndpoint('/orders');
      const params = new URLSearchParams();
      
      if (startDate) {
        params.append('startDate', startDate.toISOString());
      }
      if (endDate) {
        params.append('endDate', endDate.toISOString());
      }
      if (selectedStatus) {
        params.append('status', selectedStatus);
      }
      
      if (params.toString()) {
        url += `?${params.toString()}`;
      }

      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Error al cargar las órdenes');
      }

      setOrders(data.data);
      setTotalSales(data.totalSales || 0);
    } catch (err) {
      if (showLoading) {
        setError(err instanceof Error ? err.message : 'Error al cargar las órdenes');
      }
    } finally {
      if (showLoading) {
        setLoading(false);
      }
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (user?.role === 'admin' || user?.role === 'employee') {
      fetchOrders();
    } else {
      setLoading(false);
    }
  }, [user, startDate, endDate, selectedStatus]);

  useEffect(() => {
    if (!user || (user.role !== 'admin' && user.role !== 'employee')) return;

    const intervalId = setInterval(() => {
      fetchOrders(false);
    }, REFRESH_INTERVAL);

    return () => clearInterval(intervalId);
  }, [user, startDate, endDate, selectedStatus]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchOrders(false);
  }, [startDate, endDate, selectedStatus]);

  const handleDatePress = (type: DatePickerType) => {
    setActiveDatePicker(type);
    setShowDatePicker(true);
  };

  const handleDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(Platform.OS === 'ios');
    if (selectedDate) {
      if (activeDatePicker === 'start') {
        setStartDate(selectedDate);
      } else {
        setEndDate(selectedDate);
      }
    }
  };

  const formatDisplayDate = (date: Date | null) => {
    if (!date) return '';
    return format(date, 'dd MMM yyyy', { locale: es });
  };

  const handleStatusUpdate = async (orderId: string, newStatus: Order['status']) => {
    try {
      const response = await fetch(buildApiEndpoint(`/orders/${orderId}/status`), {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: newStatus }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Error al actualizar el estado');
      }

      setOrders(orders.map(order => 
        order._id === orderId ? { ...order, status: newStatus } : order
      ));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al actualizar el estado');
    }
  };

  const getStatusColor = (status: Order['status']) => {
    switch (status) {
      case 'pending':
        return '#f39c12';
      case 'processing':
        return '#3498db';
      case 'completed':
        return '#2ecc71';
      case 'cancelled':
        return '#e74c3c';
      default:
        return '#95a5a6';
    }
  };

  const getStatusText = (status: Order['status']) => {
    switch (status) {
      case 'pending':
        return 'Pendiente';
      case 'processing':
        return 'En proceso';
      case 'completed':
        return 'Completado';
      case 'cancelled':
        return 'Cancelado';
      default:
        return status;
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return format(date, "dd 'de' MMMM 'de' yyyy 'a las' HH:mm", { locale: es });
  };

  const renderOrderItem = ({ item }: { item: Order }) => (
    <View style={styles.orderCard}>
      <View style={styles.orderHeader}>
        <View>
          <Text style={styles.orderId}>Orden #{item._id.slice(-8)}</Text>
          {item.user ? (
            <>
              <Text style={styles.customerInfo}>
                Cliente: {item.user.name}
              </Text>
              <Text style={styles.customerEmail}>
                {item.user.email}
              </Text>
            </>
          ) : (
            <Text style={styles.customerInfo}>Cliente no disponible</Text>
          )}
        </View>
        <TouchableOpacity
          style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}
          onPress={() => {
            const statuses: Order['status'][] = ['pending', 'processing', 'completed', 'cancelled'];
            const currentIndex = statuses.indexOf(item.status);
            const nextStatus = statuses[(currentIndex + 1) % statuses.length];
            handleStatusUpdate(item._id, nextStatus);
          }}
        >
          <Text style={styles.statusText}>{getStatusText(item.status)}</Text>
          <ChevronDown size={16} color="#fff" style={styles.statusIcon} />
        </TouchableOpacity>
      </View>

      <View style={styles.orderDetails}>
        <Text style={styles.dateText}>{formatDate(item.createdAt)}</Text>
        
        <View style={styles.itemsList}>
          {item.items.map((orderItem, index) => (
            <View key={index} style={styles.itemRow}>
              <Text style={styles.itemQuantity}>{orderItem.quantity}x</Text>
              <Text style={styles.itemName}>{orderItem.product.name}</Text>
              <Text style={styles.itemPrice}>${(orderItem.price * orderItem.quantity).toFixed(2)}</Text>
            </View>
          ))}
        </View>

        {item.description && (
          <Text style={styles.description}>{item.description}</Text>
        )}

        <View style={styles.totalContainer}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalAmount}>${item.total.toFixed(2)}</Text>
        </View>
      </View>
    </View>
  );

  if (!user || (user.role !== 'admin' && user.role !== 'employee')) {
    return (
      <View style={styles.container}>
        <Text style={styles.message}>No tienes permisos para ver esta sección</Text>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#2D3436" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Gestión de Órdenes</Text>
          <Text style={styles.headerSubtitle}>Administra todas las órdenes</Text>
        </View>
        <TouchableOpacity
          style={styles.filterButton}
          onPress={() => setIsFilterVisible(!isFilterVisible)}
        >
          <Filter size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      <View style={styles.totalSalesContainer}>
        <Text style={styles.totalSalesLabel}>Total de Ventas:</Text>
        <Text style={styles.totalSalesAmount}>${totalSales.toFixed(2)}</Text>
        {(startDate || endDate) && (
          <Text style={styles.totalSalesPeriod}>
            {startDate ? formatDisplayDate(startDate) : 'Inicio'} - {endDate ? formatDisplayDate(endDate) : 'Fin'}
          </Text>
        )}
      </View>

      {isFilterVisible && (
        <View style={styles.filterContainer}>
          <View style={styles.dateInputContainer}>
            <TouchableOpacity
              style={styles.dateInput}
              onPress={() => handleDatePress('start')}
            >
              <Calendar size={20} color="#666" />
              <Text style={[styles.dateText, !startDate && styles.placeholderText]}>
                {startDate ? formatDisplayDate(startDate) : 'Fecha inicio'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.dateInput}
              onPress={() => handleDatePress('end')}
            >
              <Calendar size={20} color="#666" />
              <Text style={[styles.dateText, !endDate && styles.placeholderText]}>
                {endDate ? formatDisplayDate(endDate) : 'Fecha fin'}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.statusFilter}>
            {(['', 'pending', 'processing', 'completed', 'cancelled'] as const).map((status) => (
              <TouchableOpacity
                key={status}
                style={[
                  styles.statusFilterButton,
                  selectedStatus === status && styles.statusFilterButtonActive,
                  status === '' && styles.statusFilterButtonAll
                ]}
                onPress={() => setSelectedStatus(status)}
              >
                <Text
                  style={[
                    styles.statusFilterText,
                    selectedStatus === status && styles.statusFilterTextActive
                  ]}
                >
                  {status === '' ? 'Todos' : getStatusText(status)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {showDatePicker && (
        <DateTimePicker
          value={activeDatePicker === 'start' ? startDate || new Date() : endDate || new Date()}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={handleDateChange}
        />
      )}

      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={() => fetchOrders()}>
            <Text style={styles.retryButtonText}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      )}

      <FlatList
        data={orders}
        renderItem={renderOrderItem}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.listContainer}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#2D3436']}
            tintColor="#2D3436"
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No hay órdenes que mostrar</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    padding: 20,
    backgroundColor: '#2D3436',
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  totalSalesContainer: {
    backgroundColor: '#fff',
    margin: 16,
    padding: 16,
    borderRadius: 12,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  totalSalesLabel: {
    fontSize: 16,
    color: '#666',
    marginBottom: 4,
  },
  totalSalesAmount: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2D3436',
    marginBottom: 4,
  },
  totalSalesPeriod: {
    fontSize: 14,
    color: '#666',
    fontStyle: 'italic',
  },
  filterButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterContainer: {
    backgroundColor: '#fff',
    padding: 16,
    margin: 16,
    borderRadius: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  dateInputContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  dateInput: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 48,
    backgroundColor: '#f8f9fa',
  },
  dateText: {
    flex: 1,
    marginLeft: 8,
    fontSize: 16,
    color: '#333',
  },
  placeholderText: {
    color: '#999',
  },
  statusFilter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statusFilterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  statusFilterButtonActive: {
    backgroundColor: '#2D3436',
    borderColor: '#2D3436',
  },
  statusFilterButtonAll: {
    backgroundColor: '#fff',
    borderColor: '#2D3436',
  },
  statusFilterText: {
    fontSize: 14,
    color: '#666',
  },
  statusFilterTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  listContainer: {
    padding: 16,
    gap: 16,
  },
  orderCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  orderId: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2D3436',
    marginBottom: 4,
  },
  customerInfo: {
    fontSize: 14,
    color: '#666',
  },
  customerEmail: {
    fontSize: 12,
    color: '#999',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 4,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  statusIcon: {
    marginLeft: 2,
  },
  orderDetails: {
    padding: 16,
  },
  itemsList: {
    gap: 8,
    marginBottom: 16,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemQuantity: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2D3436',
    marginRight: 8,
    width: 32,
  },
  itemName: {
    flex: 1,
    fontSize: 14,
    color: '#333',
  },
  itemPrice: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2D3436',
  },
  description: {
    fontSize: 14,
    color: '#666',
    fontStyle: 'italic',
    marginBottom: 16,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  totalContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  totalLabel: {
    fontSize: 16,
    color: '#666',
  },
  totalAmount: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2D3436',
  },
  message: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginTop: 24,
  },
  errorContainer: {
    padding: 16,
    alignItems: 'center',
  },
  errorText: {
    fontSize: 16,
    color: '#e74c3c',
    textAlign: 'center',
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: '#2D3436',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
});