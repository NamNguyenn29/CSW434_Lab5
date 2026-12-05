import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { addNote, updateNote, deleteNote } from '../services/firestoreService';

export default function EditNoteScreen({ route, navigation }) {
  const note = route.params?.note;
  const isEditing = !!note?.id;

  const [title, setTitle] = useState(note?.title || '');
  const [content, setContent] = useState(note?.content || note?.text || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!title.trim() || !content.trim()) {
      Alert.alert('Validation', 'Please enter title and content.');
      return;
    }

    try {
      setSaving(true);

      if (isEditing) {
        await updateNote(
          note.id,
          title,
          content,
          reminderChanged ? reminderTime : undefined, // chỉ đổi khi user có chỉnh
        );
      } else {
        await addNote(title, content, reminderTime);
      }

      navigation.goBack();
    } catch (error) {
      console.log('Save note error:', error);
      Alert.alert('Error', 'Could not save note.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert('Delete Note', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteNote(note.id);
            navigation.goBack();
          } catch (error) {
            Alert.alert('Error', 'Could not delete note.');
          }
        },
      },
    ]);
  };

  const initialReminder = note?.reminderTime?.toDate?.() ?? null;
  const [reminderTime, setReminderTime] = useState(initialReminder);
  const [reminderChanged, setReminderChanged] = useState(false);

  const pickReminder = () => {
    const base = reminderTime || new Date(Date.now() + 5 * 60000);
    DateTimePickerAndroid.open({
      value: base,
      mode: 'date',
      minimumDate: new Date(),
      onChange: (e, date) => {
        if (e.type !== 'set' || !date) return;
        DateTimePickerAndroid.open({
          value: date,
          mode: 'time',
          is24Hour: true,
          onChange: (e2, time) => {
            if (e2.type !== 'set' || !time) return;
            const d = new Date(date);
            d.setHours(time.getHours(), time.getMinutes(), 0, 0);
            if (d.getTime() <= Date.now()) {
              Alert.alert('Invalid', 'Please choose a future time.');
              return;
            }
            setReminderTime(d);
            setReminderChanged(true);
          },
        });
      },
    });
  };

  const clearReminder = () => {
    setReminderTime(null);
    setReminderChanged(true);
  };

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.headerButton}>‹</Text>
          </TouchableOpacity>

          <Text style={styles.headerTitle}>
            {isEditing ? 'Edit Note' : 'New Note'}
          </Text>

          <TouchableOpacity onPress={isEditing ? handleDelete : handleSave}>
            <Text style={styles.headerButton}>{isEditing ? '⋮' : '✓'}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.editor}>
          <TextInput
            style={styles.titleInput}
            placeholder="Title"
            value={title}
            onChangeText={setTitle}
            maxLength={80}
          />

          <TextInput
            style={styles.contentInput}
            placeholder="Start writing your note..."
            value={content}
            onChangeText={setContent}
            multiline
            textAlignVertical="top"
          />
        </View>
        <View style={styles.reminderRow}>
          <TouchableOpacity onPress={pickReminder}>
            <Text style={styles.reminderText}>
              ⏰ {reminderTime ? reminderTime.toLocaleString() : 'Set reminder'}
            </Text>
          </TouchableOpacity>
          {reminderTime && (
            <TouchableOpacity onPress={clearReminder}>
              <Text style={styles.reminderClear}>✕ Remove</Text>
            </TouchableOpacity>
          )}
        </View>
        <View style={styles.toolbar}>
          <Text style={styles.tool}>B</Text>
          <Text style={[styles.tool, { fontStyle: 'italic' }]}>I</Text>
          <Text style={styles.tool}>U</Text>
          <Text style={styles.tool}>▧</Text>
          <Text style={styles.tool}>✦</Text>
        </View>

        <TouchableOpacity
          style={styles.saveButton}
          onPress={handleSave}
          disabled={saving}
        >
          <Text style={styles.saveButtonText}>
            {saving ? 'Saving...' : 'Save Note'}
          </Text>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF3B9',
  },
  header: {
    height: 65,
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerButton: {
    fontSize: 28,
    color: '#34445A',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#34445A',
  },
  editor: {
    flex: 1,
    paddingHorizontal: 25,
    paddingTop: 20,
  },
  titleInput: {
    fontSize: 27,
    fontWeight: '700',
    color: '#555',
    textAlign: 'center',
    marginBottom: 15,
  },
  contentInput: {
    flex: 1,
    fontSize: 17,
    lineHeight: 25,
    color: '#777',
  },
  toolbar: {
    height: 48,
    backgroundColor: '#F5E8A8',
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  tool: {
    fontSize: 17,
    fontWeight: '600',
    color: '#555',
  },
  saveButton: {
    backgroundColor: '#E95464',
    margin: 15,
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#FFF',
    fontWeight: '700',
    fontSize: 16,
  },
  reminderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 25,
    paddingVertical: 10,
  },
  reminderText: { fontSize: 15, color: '#34445A', fontWeight: '600' },
  reminderClear: { fontSize: 14, color: '#E95464' },
});
