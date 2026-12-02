// Recibe las notificaciones cuando la app está cerrada. La configuración llega por la dirección de registro.
importScripts("https://www.gstatic.com/firebasejs/10.14.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.14.0/firebase-messaging-compat.js");

const p = new URL(self.location.href).searchParams;
firebase.initializeApp({
  apiKey: p.get("apiKey"),
  projectId: p.get("projectId"),
  appId: p.get("appId"),
  messagingSenderId: p.get("messagingSenderId"),
});
const messaging = firebase.messaging();

// Los avisos llegan con título y texto: Firebase los muestra solo. Esto cubre mensajes solo de datos.
messaging.onBackgroundMessage((payload) => {
  if (payload.notification) return;
  const d = payload.data || {};
  self.registration.showNotification(d.titulo || "CTP Acosta", {
    body: d.texto || "",
    icon: "/icons/icon-192.png",
    data: { url: d.url || "/" },
  });
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((lista) => {
      for (const c of lista) if ("focus" in c) return c.focus();
      return clients.openWindow(url);
    })
  );
});
