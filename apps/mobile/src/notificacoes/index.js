import { Platform } from 'react-native';
import { AndroidImportance, AndroidNotificationVisibility } from 'expo-notifications';
import * as Notifications from 'expo-notifications';
import { criarEntregaNotificacoes } from './entrega';

const android = Platform.OS === 'android';

if (android) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: false,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

export const notificacoesDoSistema = criarEntregaNotificacoes({
  disponivel: android,
  prepararCanal: async ({ id, nome }) => {
    const canal = await Notifications.setNotificationChannelAsync(id, {
      name: nome,
      importance: AndroidImportance.LOW,
      lockscreenVisibility: AndroidNotificationVisibility.PRIVATE,
      enableVibrate: false,
      sound: null,
    });
    return canal?.importance !== AndroidImportance.NONE;
  },
  consultarPermissao: Notifications.getPermissionsAsync,
  solicitarPermissao: Notifications.requestPermissionsAsync,
  agendar: Notifications.scheduleNotificationAsync,
});
