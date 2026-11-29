import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

const CLOUD_NAME = 'lpalvres';
const UPLOAD_PRESET = 'proyectate';
const UPLOAD_URL = `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`;

export type ImageUploadResult =
  | { success: true; url: string }
  | { success: false; error: string };

/**
 * Uploads a picked image to Cloudinary (unsigned preset) and returns its URL.
 * On native, FormData takes a `{ uri, type, name }` object; on web the picker
 * returns a blob:/data: URI that has to be turned into a real Blob first.
 */
async function uploadAsset(
  asset: ImagePicker.ImagePickerAsset,
  fallbackName: string,
): Promise<ImageUploadResult> {
  try {
    const type = asset.mimeType ?? 'image/jpeg';
    const name = asset.fileName ?? fallbackName;
    const formData = new FormData();

    if (Platform.OS === 'web') {
      const blob = asset.file ?? (await (await fetch(asset.uri)).blob());
      formData.append('file', blob, name);
    } else {
      formData.append('file', { uri: asset.uri, type, name } as unknown as Blob);
    }
    formData.append('upload_preset', UPLOAD_PRESET);

    const response = await fetch(UPLOAD_URL, { method: 'POST', body: formData });
    if (!response.ok) {
      const text = await response.text();
      return { success: false, error: `Error Cloudinary: ${text}` };
    }

    const data = (await response.json()) as { secure_url?: string };
    if (!data.secure_url) {
      return { success: false, error: 'Cloudinary no devolvió la URL de la imagen.' };
    }
    return { success: true, url: data.secure_url };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Error al subir la imagen.',
    };
  }
}

/**
 * Opens the photo library, lets the user pick an image, uploads it to
 * Cloudinary and returns the secure URL.
 */
export async function pickAndUploadImage(
  options: {
    aspect?: [number, number];
    quality?: number;
  } = {},
): Promise<ImageUploadResult> {
  const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (status !== 'granted') {
    return {
      success: false,
      error: 'Se necesita acceso a la galería para seleccionar una imagen.',
    };
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: options.aspect ?? [1, 1],
    quality: options.quality ?? 0.8,
  });

  if (result.canceled || !result.assets?.[0]) {
    return { success: false, error: 'Selección cancelada.' };
  }

  return uploadAsset(result.assets[0], `upload_${Date.now()}.jpg`);
}

/**
 * Opens the camera, takes a photo, uploads it to Cloudinary and returns the URL.
 */
export async function takeAndUploadPhoto(
  options: {
    aspect?: [number, number];
    quality?: number;
  } = {},
): Promise<ImageUploadResult> {
  const { status } = await ImagePicker.requestCameraPermissionsAsync();
  if (status !== 'granted') {
    return {
      success: false,
      error: 'Se necesita acceso a la cámara para tomar una foto.',
    };
  }

  const result = await ImagePicker.launchCameraAsync({
    allowsEditing: true,
    aspect: options.aspect ?? [1, 1],
    quality: options.quality ?? 0.8,
  });

  if (result.canceled || !result.assets?.[0]) {
    return { success: false, error: 'Captura cancelada.' };
  }

  return uploadAsset(result.assets[0], `photo_${Date.now()}.jpg`);
}
