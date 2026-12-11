import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, FlatList, Alert, SafeAreaView, StatusBar } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function App() {
  const [members, setMembers] = useState([]);
  const [name, setName] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [price, setPrice] = useState('');

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const saved = await AsyncStorage.getItem('committeeData');
      if (saved) setMembers(JSON.parse(saved));
    } catch (e) {}
  };

  const saveData = async (newMembers) => {
    try {
      setMembers(newMembers);
      await AsyncStorage.setItem('committeeData', JSON.stringify(newMembers));
    } catch (e) {}
  };

  const addMember = () => {
    const numPrice = parseFloat(price);
    if (!name.trim() || !date.trim() || isNaN(numPrice) || numPrice <= 0) {
      Alert.alert('Ghalti', 'Naam, Date (YYYY-MM-DD) aur sahih Price darj karein!');
      return;
    }
    saveData([...members, {
      id: Date.now().toString(),
      name: name.trim(),
      startDate: date.trim(),
      nextDueDate: date.trim(),
      price: numPrice,
      paidCount: 0,
      absentCount: 0,
      lastStatus: 'Pending',
    }]);
    setName('');
    setPrice('');
  };

  const addTenDays = (dateStr) => {
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    const dt = new Date(parts[0], parts[1] - 1, parts[2]);
    dt.setDate(dt.getDate() + 10);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  };

  const markStatus = (id, status) => {
    saveData(members.map((m) => {
      if (m.id === id) {
        return status === 'P'
          ? { ...m, paidCount: m.paidCount + 1, lastStatus: 'P (Paid)', nextDueDate: addTenDays(m.nextDueDate) }
          : { ...m, absentCount: m.absentCount + 1, lastStatus: 'A (Unpaid)' };
      }
      return m;
    }));
  };

  const deleteMember = (id) => {
    Alert.alert('Delete', 'Kya is member ko delete karna hai?', [
      { text: 'Nahi', style: 'cancel' },
      { text: 'Haan', onPress: () => saveData(members.filter((m) => m.id !== id)) },
    ]);
  };

  const totalCollected = members.reduce((sum, m) => sum + m.paidCount * m.price, 0);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor="#1e88e5" barStyle="light-content" />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>📒 Committee Manager</Text>
        <View style={styles.statsBox}>
          <Text style={styles.statsText}>Members: {members.length}</Text>
          <Text style={styles.statsText}>Collected: Rs. {totalCollected.toLocaleString()}</Text>
        </View>
      </View>
      <View style={styles.card}>
        <TextInput style={styles.input} placeholder="Member Name" value={name} onChangeText={setName} />
        <View style={styles.row}>
          <TextInput style={[styles.input, { flex: 1, marginRight: 8 }]} placeholder="YYYY-MM-DD" value={date} onChangeText={setDate} />
          <TextInput style={[styles.input, { flex: 1 }]} placeholder="Price (5000)" keyboardType="numeric" value={price} onChangeText={setPrice} />
        </View>
        <TouchableOpacity style={styles.btnAdd} onPress={addMember}>
          <Text style={styles.btnText}>+ Add Member</Text>
        </TouchableOpacity>
      </View>
      <FlatList
        data={members}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.memberCard}>
            <View style={styles.memberTop}>
              <Text style={styles.memberName}>{item.name}</Text>
              <Text style={styles.memberPrice}>Rs. {item.price.toLocaleString()}</Text>
            </View>
            <Text style={styles.details}>📅 Start: {item.startDate} | ⏭️ Next Due: <Text style={{ color: '#d32f2f', fontWeight: 'bold' }}>{item.nextDueDate}</Text></Text>
            <Text style={styles.details}>✅ P: {item.paidCount} | ❌ A: {item.absentCount} | 💰 Jama: Rs. {(item.paidCount * item.price).toLocaleString()}</Text>
            <Text style={[styles.statusBadge, item.lastStatus.startsWith('P') ? styles.badgeP : item.lastStatus.startsWith('A') ? styles.badgeA : {}]}>Last: {item.lastStatus}</Text>
            <View style={styles.actions}>
              <TouchableOpacity style={styles.btnP} onPress={() => markStatus(item.id, 'P')}><Text style={styles.btnText}>P</Text></TouchableOpacity>
              <TouchableOpacity style={styles.btnA} onPress={() => markStatus(item.id, 'A')}><Text style={styles.btnText}>A</Text></TouchableOpacity>
              <TouchableOpacity style={styles.btnDel} onPress={() => deleteMember(item.id)}><Text style={styles.btnText}>🗑️</Text></TouchableOpacity>
            </View>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f2f5', padding: 15, paddingTop: 35 },
  header: { backgroundColor: '#1e88e5', padding: 18, borderRadius: 14, marginBottom: 15 },
  headerTitle: { color: 'white', fontSize: 22, fontWeight: 'bold', textAlign: 'center', marginBottom: 10 },
  statsBox: { flexDirection: 'row', justifyContent: 'space-around', backgroundColor: 'rgba(255,255,255,0.2)', padding: 10, borderRadius: 8 },
  statsText: { color: 'white', fontWeight: 'bold', fontSize: 14 },
  card: { backgroundColor: 'white', padding: 15, borderRadius: 14, marginBottom: 15 },
  row: { flexDirection: 'row' },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 10, marginBottom: 10, fontSize: 15 },
  btnAdd: { backgroundColor: '#2e7d32', padding: 13, borderRadius: 8, alignItems: 'center' },
  btnText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
  memberCard: { backgroundColor: 'white', padding: 15, borderRadius: 14, marginBottom: 12, borderLeftWidth: 5, borderLeftColor: '#1e88e5' },
  memberTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  memberName: { fontSize: 18, fontWeight: 'bold' },
  memberPrice: { backgroundColor: '#e3f2fd', color: '#1565c0', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 15, fontWeight: 'bold' },
  details: { fontSize: 13, color: '#555', marginBottom: 4 },
  statusBadge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 5, fontSize: 12, fontWeight: 'bold', marginVertical: 6, backgroundColor: '#eee' },
  badgeP: { backgroundColor: '#e8f5e9', color: '#2e7d32' },
  badgeA: { backgroundColor: '#ffebee', color: '#c62828' },
  actions: { flexDirection: 'row', gap: 10 },
  btnP: { flex: 1, backgroundColor: '#43a047', padding: 12, borderRadius: 8, alignItems: 'center' },
  btnA: { flex: 1, backgroundColor: '#e53935', padding: 12, borderRadius: 8, alignItems: 'center' },
  btnDel: { backgroundColor: '#9e9e9e', padding: 12, borderRadius: 8, alignItems: 'center', paddingHorizontal: 15 },
});
