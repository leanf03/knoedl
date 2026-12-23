// Brücke zu den iPhone-Funktionen. Wird mit esbuild zu www/native.js gebündelt.
import {Capacitor} from '@capacitor/core';
import {LocalNotifications} from '@capacitor/local-notifications';
import {Haptics,ImpactStyle,NotificationType} from '@capacitor/haptics';
import {Filesystem,Directory,Encoding} from '@capacitor/filesystem';
import {Share} from '@capacitor/share';
import {StatusBar,Style} from '@capacitor/status-bar';
if(Capacitor.isNativePlatform())window.KNN={LocalNotifications,Haptics,ImpactStyle,NotificationType,Filesystem,Directory,Encoding,Share,StatusBar,Style};
