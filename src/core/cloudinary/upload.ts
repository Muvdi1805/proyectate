import * as ImagePicker from 'expo-image-picker';

const CLOUD_NAME = 'lpalvres';
const UPLOAD_PRESET = 'proyectate';
const UPLOAD_URL = `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`;

export type ImageUploadResult =
  | { success: true; url: string }
  | { success: false; error: string };

/**
 * Opens the device photo library, lets the user pick an image,
 * uploads it to Cloudinary (unsigned), and returns the secure URL.
 */
export async function pickAndUploadImage(
  options: {
    aspect?: [number, number];
    quality?: number;
  } = {},
): Promise<ImageUploadResult> {
  // 1. Request permission
  const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (status !== 'granted') {
    return {
      success: false,
      error: 'Se necesita acceso a la galería para seleccionar una imagen.',
    };
  }

  // 2. Open image picker
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: options.aspect ?? [1, 1],
    quality: options.quality ?? 0.8,
  });

  if (result.canceled || !result.assets?.[0]) {
    return { success: false, error: 'Selección cancelada.' };
  }

  const asset = result.assets[0];

  // 3. Upload to Cloudinary via unsigned upload preset
  try {
    const formData = new FormData();
    formData.append('file', {
      uri: asset.uri,
      type: asset.mimeType ?? 'image/jpeg',
      name: asset.fileName ?? `upload_${Date.now()}.jpg`,
    } as unknown as Blob);
    formData.append('upload_preset', UPLOAD_PRESET);

    const response = await fetch(UPLOAD_URL, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const text = await response.text();
      return { success: false, error: `Error Cloudinary: ${text}` };
    }

    const data = await response.json() as { secure_url: string };
    return { success: true, url: data.secure_url };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Error al subir la imagen.',
    };
  }
}

/**
 * Opens the camera, takes a photo, uploads it to Cloudinary, and returns the URL.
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

  const asset = result.assets[0];

  try {
    const formData = new FormData();
    formData.append('file', {
      uri: asset.uri,
      type: asset.mimeType ?? 'image/jpeg',
      name: `photo_${Date.now()}.jpg`,
    } as unknown as Blob);
    formData.append('upload_preset', UPLOAD_PRESET);

    const response = await fetch(UPLOAD_URL, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const text = await response.text();
      return { success: false, error: `Error Cloudinary: ${text}` };
    }

    const data = await response.json() as { secure_url: string };
    return { success: true, url: data.secure_url };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Error al subir la foto.',
    };
  }
}
