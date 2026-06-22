import React from 'react';
import {
  Modal, View, Text, StyleSheet, TouchableOpacity, TouchableWithoutFeedback,
} from 'react-native';
import { useTheme } from '../contexts/ThemeContext';
import { Typography, Spacing, BorderRadius } from '../theme';

export interface DialogButton {
  text: string;
  onPress?: () => void;
  style?: 'default' | 'cancel' | 'destructive';
}

interface DialogProps {
  visible: boolean;
  title: string;
  message?: string;
  buttons: DialogButton[];
  onDismiss?: () => void;
}

export const Dialog: React.FC<DialogProps> = ({ visible, title, message, buttons, onDismiss }) => {
  const { colors } = useTheme();

  return (
    <Modal transparent animationType="fade" visible={visible} statusBarTranslucent onRequestClose={onDismiss}>
      <TouchableWithoutFeedback onPress={onDismiss}>
        <View style={s.overlay}>
          <TouchableWithoutFeedback>
            <View style={[s.box, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
              <Text style={[s.title, { color: colors.text }]}>{title}</Text>
              {message ? <Text style={[s.message, { color: colors.textSecondary }]}>{message}</Text> : null}
              <View style={[s.divider, { backgroundColor: colors.border }]} />
              <View style={s.buttons}>
                {buttons.map((btn, i) => (
                  <React.Fragment key={btn.text}>
                    {i > 0 && <View style={[s.btnDivider, { backgroundColor: colors.border }]} />}
                    <TouchableOpacity
                      style={s.btn}
                      onPress={() => { btn.onPress?.(); onDismiss?.(); }}
                      activeOpacity={0.6}
                    >
                      <Text style={[
                        s.btnText,
                        btn.style === 'destructive' && s.btnDestructive,
                        btn.style === 'cancel' && { color: colors.textSecondary },
                        btn.style === 'default' && { color: colors.text, fontWeight: '600' },
                        !btn.style && { color: colors.text, fontWeight: '600' },
                      ]}>
                        {btn.text}
                      </Text>
                    </TouchableOpacity>
                  </React.Fragment>
                ))}
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xxxl,
  },
  box: {
    width: '100%',
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  title: {
    fontSize: Typography.fontSizeMd,
    fontWeight: '700',
    textAlign: 'center',
    paddingTop: Spacing.xl,
    paddingHorizontal: Spacing.xl,
  },
  message: {
    fontSize: Typography.fontSizeSm,
    textAlign: 'center',
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.lg,
    paddingHorizontal: Spacing.xl,
    lineHeight: 20,
  },
  divider: { height: 1 },
  buttons: { flexDirection: 'row' },
  btnDivider: { width: 1 },
  btn: {
    flex: 1,
    paddingVertical: Spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: {
    fontSize: Typography.fontSizeMd,
  },
  btnDestructive: {
    color: '#DC2626',
    fontWeight: '600',
  },
});
