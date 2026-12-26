import * as Apple from 'expo-apple-authentication';

/** Apple's own button, which its rules ask for. */
export const AppleButton = ({ onPress }: { onPress: () => void }) => (
  <Apple.AppleAuthenticationButton onPress={onPress} cornerRadius={0} style={{ width: '100%', height: 52 }}
    buttonType={Apple.AppleAuthenticationButtonType.CONTINUE} buttonStyle={Apple.AppleAuthenticationButtonStyle.WHITE} />
);
