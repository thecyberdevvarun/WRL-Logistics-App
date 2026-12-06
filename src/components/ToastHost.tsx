import { CircleCheck, TriangleAlert } from 'lucide-react-native';
import { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useToast } from '../state/toast';
import { alpha, colors, fonts, radius } from '../theme';

/** Top-centre toast (react-hot-toast's "top-center"), one at a time. */
export function ToastHost() {
  const { current, dismiss } = useToast();
  const insets = useSafeAreaInsets();
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!current) return;
    anim.setValue(0);
    Animated.timing(anim, { toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [current, anim]);

  if (!current) return null;
  const tone = current.isError ? colors.red : colors.green;
  const Icon = current.isError ? TriangleAlert : CircleCheck;

  return (
    <View pointerEvents="box-none" style={[styles.host, { top: insets.top + 68 }]}>
      <Animated.View
        style={{
          opacity: anim,
          transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [-16, 0] }) }],
        }}
      >
        <Pressable onPress={dismiss} accessibilityRole="alert" style={[styles.toast, { borderColor: alpha(tone, 0.45) }]}>
          <View style={[styles.accent, { backgroundColor: tone }]} />
          <Icon size={20} color={tone} strokeWidth={2.4} />
          <Text style={styles.text} numberOfLines={3}>
            {current.text}
          </Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: 16, zIndex: 50 },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    maxWidth: 520,
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingVertical: 13,
    paddingRight: 16,
    paddingLeft: 18,
    overflow: 'hidden',
    elevation: 12,
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
  },
  accent: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4 },
  text: { flexShrink: 1, color: colors.text, fontFamily: fonts.medium, fontSize: 14, lineHeight: 19 },
});
