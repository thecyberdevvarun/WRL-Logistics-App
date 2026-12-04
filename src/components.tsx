import React from 'react';
import { ActivityIndicator, Pressable, StyleProp, Text, TextInput, TextInputProps, TextStyle, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C, radius } from './theme';

export function Button({ title, onPress, variant = 'primary', disabled, loading, icon }: {
  title: string; onPress: () => void; variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  disabled?: boolean; loading?: boolean; icon?: keyof typeof Ionicons.glyphMap;
}) {
  const bg = variant === 'primary' ? C.blue : variant === 'danger' ? '#542A36' : variant === 'secondary' ? C.surface2 : 'transparent';
  const color = variant === 'primary' ? '#071322' : variant === 'danger' ? '#FF9AA0' : variant === 'secondary' ? C.text : C.muted;
  return <Pressable onPress={onPress} disabled={disabled || loading} style={({ pressed }) => ({
    minHeight: 48, paddingHorizontal: 16, borderRadius: radius.md, backgroundColor: bg,
    borderWidth: variant === 'ghost' ? 0 : 1, borderColor: variant === 'primary' ? C.blue : C.border,
    alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 9,
    opacity: disabled ? 0.45 : pressed ? 0.78 : 1,
  })}>
    {loading ? <ActivityIndicator color={color}/> : icon ? <Ionicons name={icon} size={18} color={color}/> : null}
    <Text style={{ color, fontSize: 14, fontWeight: '800' }}>{title}</Text>
  </Pressable>;
}
export function Field({ label, value, onChangeText, placeholder, required, style, ...props }: TextInputProps & {
  label: string; value: string; onChangeText: (v: string) => void; required?: boolean; style?: StyleProp<TextStyle>;
}) {
  return <View style={[{ gap: 7, flex: 1 }, style]}>
    <Text style={{ color: C.muted, fontSize: 12, fontWeight: '700', letterSpacing: 0.5 }}>{label.toUpperCase()}{required ? ' *' : ''}</Text>
    <TextInput
      value={value} onChangeText={onChangeText} placeholder={placeholder || `Enter ${label.toLowerCase()}`}
      placeholderTextColor={C.subtle} autoCapitalize="characters" autoCorrect={false}
      returnKeyType="done" underlineColorAndroid="transparent"
      {...props}
      style={[{
        minHeight: 48, borderRadius: radius.md, borderWidth: 1, borderColor: C.border,
        backgroundColor: '#0D1728', paddingHorizontal: 13, color: C.text, fontSize: 15,
      }, props.style as any]}
    />
  </View>;
}
export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: radius.lg, padding: 16, gap: 14 }, style]}>{children}</View>;
}
export function SectionTitle({ title, right }: { title: string; right?: string }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8, marginBottom: 10 }}>
    <Text style={{ color: C.text, fontSize: 15, fontWeight: '800' }}>{title}</Text>
    {right ? <Text style={{ color: C.muted, fontSize: 12 }}>{right}</Text> : null}
  </View>;
}
export function StatusPill({ value }: { value?: string | null }) {
  const exported = (value || '').toLowerCase() === 'exported';
  return <View style={{ backgroundColor: exported ? '#123A32' : '#3A3020', borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 6 }}>
    <Text style={{ color: exported ? C.green : C.amber, fontSize: 11, fontWeight: '800' }}>{value || 'IN PROGRESS'}</Text>
  </View>;
}
export function EmptyState({ title, message, icon = 'file-tray-outline' }: { title: string; message: string; icon?: keyof typeof Ionicons.glyphMap }) {
  return <View style={{ alignItems: 'center', paddingVertical: 28, gap: 8 }}>
    <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={icon} size={23} color={C.subtle}/>
    </View>
    <Text style={{ color: C.text, fontSize: 14, fontWeight: '700' }}>{title}</Text>
    <Text style={{ color: C.muted, fontSize: 12, textAlign: 'center', lineHeight: 18 }}>{message}</Text>
  </View>;
}
