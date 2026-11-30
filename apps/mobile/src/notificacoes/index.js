import { Platform } from 'react-native';
import { AndroidImportance, AndroidNotificationVisibility } from 'expo-notifications';
import * as Notifications from 'expo-notifications';
import { criarEntregaNotificacoes } from './entrega';

const android = Platform.OS === 'android';

if (android) {
  Notifications.setNotificationHandler({
    handleNotification: async ({ request }) => ({
      shouldShowBanner: request.content.data?.testeDesenvolvedor === true,
      shouldShowList: true,
      shouldPlaySound: request.content.data?.testeDesenvolvedor === true,
      shouldSetBadge: false,
    }),
  });
}

export const notificacoesDoSistema = criarEntregaNotificacoes({
  disponivel: android,
  prepararCanal: async ({ id, nome, teste }) => {
    const canal = await Notifications.setNotificationChannelAsync(id, {
      name: nome,
      importance: teste ? AndroidImportance.HIGH : AndroidImportance.LOW,
      lockscreenVisibility: AndroidNotificationVisibility.PRIVATE,
      enableVibrate: false,
      sound: teste ? 'default' : null,
    });
    return canal?.importance !== AndroidImportance.NONE;
  },
  consultarPermissao: Notifications.getPermissionsAsync,
  solicitarPermissao: Notifications.requestPermissionsAsync,
  agendar: Notifications.scheduleNotificationAsync,
});
