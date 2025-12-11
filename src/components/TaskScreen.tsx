import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Modal,
} from 'react-native';
import Toast from 'react-native-toast-message';
import { LinearGradient } from 'expo-linear-gradient';
import { getData, saveData, removeData } from '../../utils/storage';
import { User } from '../../App';

type Place = {
  id: number;
  name: string;
  description?: string;
  date?: string;       // dd/mm/yyyy (opcional para visitas)
  time?: string;       // hh:mm AM/PM (opcional para visitas)
  timestamp?: number;  // epoch ms de fecha/hora
};

type PlacesScreenProps = {
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
};

export default function PlacesScreen({ setUser }: PlacesScreenProps) {
  const [placeName, setPlaceName] = useState('');
  const [places, setPlaces] = useState<Place[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  // Opcionales: fecha y hora de visita
  const [dateInput, setDateInput] = useState('');
  const [timeInput, setTimeInput] = useState('');

  // Modal de edición
  const [isEditModalVisible, setEditModalVisible] = useState(false);
  const [currentEditingPlace, setCurrentEditingPlace] = useState<Place | null>(null);
  const [editedName, setEditedName] = useState('');
  const [editedDateInput, setEditedDateInput] = useState('');
  const [editedTimeInput, setEditedTimeInput] = useState('');

  useEffect(() => {
    const loadData = async () => {
      const user = await getData<User>('currentUser');
      if (user) {
        const allPlaces = (await getData<{ [email: string]: Place[] }>('places')) || {};
        setCurrentUser(user);
        setPlaces(allPlaces[user.email] || []);
      }

      // Inicializa inputs con fecha/hora actual
      const now = new Date();
      setDateInput(formatDate(now));
      setTimeInput(formatTime(now));
    };
    loadData();
  }, []);

  const addPlace = async () => {
    if (!placeName || !currentUser) return;

    // Parsear fecha/hora
    const [day, month, year] = dateInput.split('/').map(Number);
    const [time, ampm] = timeInput.split(' ');
    let [hours, minutes] = time.split(':').map(Number);
    if (ampm === 'PM' && hours < 12) hours += 12;
    if (ampm === 'AM' && hours === 12) hours = 0;

    const selectedDateTime = new Date(year, month - 1, day, hours, minutes);
    if (selectedDateTime.getTime() < Date.now()) {
      alert('La fecha/hora seleccionada debe ser futura.');
      return;
    }

    const allPlaces = (await getData<{ [email: string]: Place[] }>('places')) || {};
    const userPlaces = allPlaces[currentUser.email] || [];
    const newPlace: Place = {
      id: Date.now(),
      name: placeName,
      date: dateInput,
      time: timeInput,
      timestamp: selectedDateTime.getTime(),
    };

    const updatedPlaces = [...userPlaces, newPlace];
    allPlaces[currentUser.email] = updatedPlaces;
    await saveData('places', allPlaces);
    setPlaces(updatedPlaces);
    setPlaceName('');
  };

  const deletePlace = async (placeId: number) => {
    if (!currentUser) return;
    const updatedPlaces = places.filter((p) => p.id !== placeId);
    setPlaces(updatedPlaces);
    const allPlaces = (await getData<{ [email: string]: Place[] }>('places')) || {};
    allPlaces[currentUser.email] = updatedPlaces;
    await saveData('places', allPlaces);
  };

  const handleEditPress = (place: Place) => {
    setCurrentEditingPlace(place);
    setEditedName(place.name);
    setEditedDateInput(place.date || '');
    setEditedTimeInput(place.time || '');
    setEditModalVisible(true);
  };

  const handleSaveEdit = async () => {
    if (!currentUser || !currentEditingPlace) return;

    const [day, month, year] = editedDateInput.split('/').map(Number);
    const [time, ampm] = editedTimeInput.split(' ');
    let [hours, minutes] = time.split(':').map(Number);
    if (ampm === 'PM' && hours < 12) hours += 12;
    if (ampm === 'AM' && hours === 12) hours = 0;
    const editedTimestamp = new Date(year, month - 1, day, hours, minutes).getTime();

    const updatedPlaces = places.map((p) =>
      p.id === currentEditingPlace.id
        ? { ...p, name: editedName, date: editedDateInput, time: editedTimeInput, timestamp: editedTimestamp }
        : p
    );
    setPlaces(updatedPlaces);

    const allPlaces = (await getData<{ [email: string]: Place[] }>('places')) || {};
    allPlaces[currentUser.email] = updatedPlaces;
    await saveData('places', allPlaces);

    setEditModalVisible(false);
    setCurrentEditingPlace(null);
    setEditedName('');
    setEditedDateInput('');
    setEditedTimeInput('');
  };

  const logout = async () => {
    await removeData('currentUser');
    setUser(null);
  };

  const formatDate = (d: Date) => {
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const formatTime = (d: Date) => {
    let hours = d.getHours();
    const minutes = String(d.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    if (hours === 0) hours = 12;
    return `${String(hours).padStart(2, '0')}:${minutes} ${ampm}`;
  };

  return (
    <LinearGradient colors={['#fce7f3', '#f5d0fe', '#ede9fe']} style={styles.gradientContainer}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Lugares Turísticos</Text>
          <TouchableOpacity onPress={logout}>
            <Text style={styles.logoutText}>Cerrar Sesión</Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.mainContent}>
          <LinearGradient colors={['#fbcfe8', '#e9d5ff']} style={styles.formContainer}>
            <Text style={styles.formTitle}>Registrar Nuevo Lugar</Text>

            <TextInput
              placeholder="Nombre del lugar"
              placeholderTextColor="#9b6fd9"
              value={placeName}
              onChangeText={setPlaceName}
              style={styles.input}
            />

            <TextInput
              placeholder="Fecha de visita (dd/mm/aaaa)"
              placeholderTextColor="#9b6fd9"
              value={dateInput}
              onChangeText={setDateInput}
              style={styles.input}
              keyboardType="numeric"
            />

            <TextInput
              placeholder="Hora de visita (hh:mm AM/PM)"
              placeholderTextColor="#9b6fd9"
              value={timeInput}
              onChangeText={setTimeInput}
              style={styles.input}
            />

            <TouchableOpacity style={styles.buttonPrimary} onPress={addPlace}>
              <Text style={styles.buttonText}>Guardar Lugar</Text>
            </TouchableOpacity>
          </LinearGradient>

          <LinearGradient colors={['#f5d0fe', '#e9d5ff']} style={styles.taskListContainer}>
            <Text style={styles.listTitle}>Lista de Lugares</Text>
            <FlatList
              data={places.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0))}
              keyExtractor={(item) => item.id.toString()}
              renderItem={({ item }) => (
                <View style={styles.taskItem}>
                  <View style={styles.taskContent}>
                    <Text style={styles.taskItemText}>{item.name}</Text>
                    {item.date && <Text style={styles.taskDate}>📅 {item.date}</Text>}
                    {item.time && <Text style={styles.taskDate}>⏰ {item.time}</Text>}
                  </View>
                  <View style={styles.taskActions}>
                    <TouchableOpacity onPress={() => handleEditPress(item)}>
                      <Text style={styles.actionIcon}>✏️</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => deletePlace(item.id)}>
                      <Text style={styles.actionIcon}>🗑️</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
              ListEmptyComponent={<Text style={styles.emptyText}>¡No hay lugares registrados aún! 🌸</Text>}
            />
          </LinearGradient>
        </ScrollView>
      </SafeAreaView>

      <Modal
        animationType="slide"
        transparent={true}
        visible={isEditModalVisible}
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.formTitle}>Editar Lugar</Text>
            <TextInput
              placeholder="Nombre del lugar"
              placeholderTextColor="#9b6fd9"
              value={editedName}
              onChangeText={setEditedName}
              style={styles.input}
            />
            <TextInput
              placeholder="Fecha de visita (dd/mm/aaaa)"
              placeholderTextColor="#9b6fd9"
              value={editedDateInput}
              onChangeText={setEditedDateInput}
              style={styles.input}
              keyboardType="numeric"
            />
            <TextInput
              placeholder="Hora de visita (hh:mm AM/PM)"
              placeholderTextColor="#9b6fd9"
              value={editedTimeInput}
              onChangeText={setEditedTimeInput}
              style={styles.input}
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity style={[styles.buttonPrimary, styles.buttonCancel]} onPress={() => setEditModalVisible(false)}>
                <Text style={styles.buttonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.buttonPrimary} onPress={handleSaveEdit}>
                <Text style={styles.buttonText}>Guardar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </LinearGradient>
  );
}

// Mantener estilos idénticos al original
const styles = StyleSheet.create({
  gradientContainer: { flex: 1 },
  safeArea: { flex: 1 },
  header: {
    backgroundColor: '#fff',
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderColor: '#f3e8ff',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 3,
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#6d28d9' },
  logoutText: { color: '#9333ea', fontWeight: '600' },
  mainContent: { padding: 20, flexGrow: 1, gap: 15 },
  formContainer: {
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  formTitle: { fontSize: 18, fontWeight: '700', color: '#7e22ce', marginBottom: 12, textAlign: 'center' },
  input: {
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 16,
    borderColor: '#d8b4fe',
    borderWidth: 1,
    color: '#6b21a8',
    marginBottom: 12,
  },
  buttonPrimary: {
    backgroundColor: '#a855f7',
    borderRadius: 10,
    paddingVertical: 12,
    shadowColor: '#7e22ce',
    shadowOpacity: 0.28,
    shadowRadius: 8,
  },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700', textAlign: 'center' },
  taskListContainer: { borderRadius: 20, padding: 16, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 8, elevation: 3 },
  listTitle: { fontSize: 18, fontWeight: '700', color: '#7e22ce', marginBottom: 10, textAlign: 'center' },
  taskItem: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderLeftWidth: 5,
    borderLeftColor: '#c084fc',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  taskContent: { flex: 1 },
  taskItemText: { color: '#4b0082', fontSize: 16, fontWeight: '600' },
  taskDate: { color: '#9333ea', fontSize: 14, marginTop: 6 },
  taskActions: { flexDirection: 'row', gap: 15 },
  actionIcon: { fontSize: 20 },
  emptyText: { textAlign: 'center', color: '#6b21a8', marginTop: 20 },
  modalContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0, 0, 0, 0.5)' },
  modalContent: { width: '90%', backgroundColor: '#f3e8ff', borderRadius: 20, padding: 20, alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 8, elevation: 5 },
  modalButtons: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', marginTop: 10, gap: 10 },
  buttonCancel: { backgroundColor: '#d8b4fe' },
});
