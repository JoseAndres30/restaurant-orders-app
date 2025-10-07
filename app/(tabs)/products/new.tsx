import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Image, ActivityIndicator, Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { z } from 'zod';
import { buildApiEndpoint } from '@/config/api';
import { useAuth } from '@/hooks/useAuth';

const productSchema = z.object({
  name: z.string().min(1, 'El nombre es requerido'),
  description: z.string().min(1, 'La descripción es requerida'),
  price: z.number().min(0.01, 'El precio debe ser mayor a 0'),
  category: z.enum(['hamburguesa', 'hot dog', 'bebida'], {
    errorMap: () => ({ message: 'Categoría inválida' }),
  }),
  image: z.string().url('URL de imagen inválida').optional().or(z.literal('')),
});

type ProductForm = z.infer<typeof productSchema>;

export default function ProductScreen() {
  const { productId } = useLocalSearchParams<{ productId: string }>();
  const { token } = useAuth();
  const isEditing = Boolean(productId);
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState<ProductForm>({
    name: '',
    description: '',
    price: 0,
    category: 'hamburguesa',
    image: '',
  });
  const [errors, setErrors] = useState<Partial<Record<keyof ProductForm, string>>>({});

  useEffect(() => {
    if (productId) {
      fetchProduct();
    }
  }, [productId]);

  const fetchProduct = async () => {
    try {
      setLoading(true);
      const response = await fetch(buildApiEndpoint(`/products/${productId}`));
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Error al cargar el producto');
      }

      setForm({
        name: data.data.name,
        description: data.data.description,
        price: data.data.price,
        category: data.data.category,
        image: data.data.image || '',
      });
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Error al cargar el producto');
      router.back();
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    try {
      productSchema.parse(form);
      setLoading(true);

      const url = buildApiEndpoint(isEditing ? `/products/${productId}` : '/products');
      const method = isEditing ? 'PUT' : 'POST';

      const formData = { ...form };
      if (!formData.image) {
        delete formData.image;
      }

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || `Error al ${isEditing ? 'actualizar' : 'crear'} el producto`);
      }

      router.back();
    } catch (error) {
      if (error instanceof z.ZodError) {
        const formattedErrors: Partial<Record<keyof ProductForm, string>> = {};
        error.errors.forEach((err) => {
          if (err.path[0]) {
            formattedErrors[err.path[0] as keyof ProductForm] = err.message;
          }
        });
        setErrors(formattedErrors);
      } else {
        Alert.alert('Error', error instanceof Error ? error.message : 'Error al procesar la solicitud');
      }
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2D3436" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.form}>
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Nombre</Text>
          <TextInput
            style={styles.input}
            value={form.name}
            onChangeText={(text) => {
              setForm((prev) => ({ ...prev, name: text }));
              setErrors((prev) => ({ ...prev, name: undefined }));
            }}
            placeholder="Nombre del producto"
          />
          {errors.name && <Text style={styles.errorText}>{errors.name}</Text>}
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Descripción</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={form.description}
            onChangeText={(text) => {
              setForm((prev) => ({ ...prev, description: text }));
              setErrors((prev) => ({ ...prev, description: undefined }));
            }}
            placeholder="Descripción del producto"
            multiline
            numberOfLines={4}
          />
          {errors.description && <Text style={styles.errorText}>{errors.description}</Text>}
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Precio (USD)</Text>
          <TextInput
            style={styles.input}
            value={form.price.toString()}
            onChangeText={(text) => {
              const price = parseFloat(text) || 0;
              setForm((prev) => ({ ...prev, price }));
              setErrors((prev) => ({ ...prev, price: undefined }));
            }}
            placeholder="0.00"
            keyboardType="decimal-pad"
          />
          {errors.price && <Text style={styles.errorText}>{errors.price}</Text>}
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Categoría</Text>
          <View style={styles.categoryContainer}>
            {(['hamburguesa', 'hot dog', 'bebida'] as const).map((category) => (
              <TouchableOpacity
                key={category}
                style={[
                  styles.categoryButton,
                  form.category === category && styles.categoryButtonActive,
                ]}
                onPress={() => {
                  setForm((prev) => ({ ...prev, category }));
                  setErrors((prev) => ({ ...prev, category: undefined }));
                }}
              >
                <Text
                  style={[
                    styles.categoryButtonText,
                    form.category === category && styles.categoryButtonTextActive,
                  ]}
                >
                  {category}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          {errors.category && <Text style={styles.errorText}>{errors.category}</Text>}
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>URL de la imagen (opcional)</Text>
          <TextInput
            style={styles.input}
            value={form.image}
            onChangeText={(text) => {
              setForm((prev) => ({ ...prev, image: text }));
              setErrors((prev) => ({ ...prev, image: undefined }));
            }}
            placeholder="https://ejemplo.com/imagen.jpg"
            autoCapitalize="none"
          />
          {errors.image && <Text style={styles.errorText}>{errors.image}</Text>}
        </View>

        {form.image && (
          <View style={styles.imagePreviewContainer}>
            <Text style={styles.label}>Vista previa</Text>
            <Image source={{ uri: form.image }} style={styles.imagePreview} />
          </View>
        )}

        <TouchableOpacity 
          style={[styles.submitButton, loading && styles.submitButtonDisabled]} 
          onPress={handleSubmit}
          disabled={loading}
        >
          <Text style={styles.submitButtonText}>
            {isEditing ? 'Actualizar Producto' : 'Crear Producto'}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
  },
  form: {
    padding: 16,
    gap: 16,
  },
  inputContainer: {
    gap: 8,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#fff',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  errorText: {
    color: '#ff6b6b',
    fontSize: 14,
  },
  categoryContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  categoryButton: {
    flex: 1,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#ddd',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  categoryButtonActive: {
    backgroundColor: '#2D3436',
    borderColor: '#2D3436',
  },
  categoryButtonText: {
    color: '#666',
    fontSize: 14,
    textTransform: 'capitalize',
  },
  categoryButtonTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  imagePreviewContainer: {
    gap: 8,
  },
  imagePreview: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    backgroundColor: '#f5f5f5',
  },
  submitButton: {
    backgroundColor: '#2D3436',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 16,
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});