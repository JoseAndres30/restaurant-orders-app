import { useEffect, useRef } from 'react';
import { StyleSheet, Text, View, Image, TouchableOpacity, Linking, ScrollView, Animated } from 'react-native';
import { Instagram, MapPin, Phone, Clock, ExternalLink } from 'lucide-react-native';

const INSTAGRAM_URL = 'https://www.instagram.com/juli.047?igsh=c3I2ZHp2eGFiNG5y';
const WHATSAPP_URL = 'https://wa.me/+584247708616';
const MAPS_URL = 'https://maps.app.goo.gl/sz2TzGECB2LYfSLUA';

const schedules = [
  { day: 'Lunes a Jueves', hours: '11:00 AM - 10:00 PM' },
  { day: 'Viernes y Sábado', hours: '11:00 AM - 11:00 PM' },
  { day: 'Domingo', hours: '12:00 PM - 9:00 PM' }
];

export default function HomeScreen() {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      })
    ]).start();
  }, []);

  const handleInstagramPress = () => {
    Linking.openURL(INSTAGRAM_URL);
  };

  const handleWhatsAppPress = () => {
    Linking.openURL(WHATSAPP_URL);
  };

  const handleLocationPress = () => {
    Linking.openURL(MAPS_URL);
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Image
          source={{ uri: 'https://images.unsplash.com/photo-1561758033-d89a9ad46330?q=80&w=2070&auto=format&fit=crop' }}
          style={styles.headerImage}
        />
        <View style={styles.headerOverlay} />
        <View style={styles.headerContent}>
          <Text style={styles.logo}>🌭 🍔</Text>
          <Text style={styles.title}>Hot Dogs Burguers</Text>
          <Text style={styles.subtitle}>Sabor que no podrás resistir</Text>
        </View>
      </View>

      <Animated.View 
        style={[
          styles.content,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }
        ]}
      >
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ubicación</Text>
          <TouchableOpacity style={styles.locationCard} onPress={handleLocationPress}>
            <MapPin size={24} color="#FF4B2B" />
            <View style={styles.locationInfo}>
              <Text style={styles.locationText}>
                Capacho Viejo 
              </Text>
              <Text style={styles.locationSubtext}>
                Táchira, Venezuela
              </Text>
            </View>
            <ExternalLink size={20} color="#666" />
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Horario</Text>
          <View style={styles.scheduleCard}>
            <Clock size={24} color="#FF4B2B" style={styles.scheduleIcon} />
            {schedules.map((schedule, index) => (
              <View key={index} style={styles.scheduleItem}>
                <Text style={styles.scheduleDay}>{schedule.day}</Text>
                <Text style={styles.scheduleHours}>{schedule.hours}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Contáctanos</Text>
          <View style={styles.socialButtons}>
            <TouchableOpacity 
              style={[styles.socialButton, styles.instagramButton]} 
              onPress={handleInstagramPress}
            >
              <Instagram size={24} color="#fff" />
              <Text style={styles.socialButtonText}>Instagram</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.socialButton, styles.whatsappButton]} 
              onPress={handleWhatsAppPress}
            >
              <Phone size={24} color="#fff" />
              <Text style={styles.socialButtonText}>WhatsApp</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Animated.View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    height: 400,
    position: 'relative',
  },
  headerImage: {
    width: '100%',
    height: '100%',
    position: 'absolute',
  },
  headerOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  headerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  logo: {
    fontSize: 64,
    marginBottom: 20,
  },
  title: {
    fontSize: 42,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 18,
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
  },
  content: {
    flex: 1,
    padding: 20,
    marginTop: -50,
    backgroundColor: '#fff',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
  },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2D3436',
    marginBottom: 16,
  },
  locationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  locationInfo: {
    flex: 1,
    marginLeft: 16,
    marginRight: 8,
  },
  locationText: {
    fontSize: 16,
    color: '#2D3436',
    fontWeight: '600',
    marginBottom: 4,
  },
  locationSubtext: {
    fontSize: 14,
    color: '#666',
  },
  scheduleCard: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  scheduleIcon: {
    marginBottom: 16,
  },
  scheduleItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  scheduleDay: {
    fontSize: 16,
    color: '#2D3436',
    fontWeight: '600',
  },
  scheduleHours: {
    fontSize: 16,
    color: '#666',
  },
  socialButtons: {
    flexDirection: 'row',
    gap: 16,
  },
  socialButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 8,
  },
  instagramButton: {
    backgroundColor: '#E1306C',
  },
  whatsappButton: {
    backgroundColor: '#25D366',
  },
  socialButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});