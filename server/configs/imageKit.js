// import ImageKit from 'imagekit';

// const imagekit = new ImageKit({
//   publicKey: process.env.IMAGEKIT_PUBLIC_KEY,
//   privateKey: process.env.IMAGEKIT_PRIVATE_KEY,
//   urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT,
// });

// /**
//  * Upload a multer memory-storage file to ImageKit and return an optimised URL.
//  * @param {Express.Multer.File} file
//  * @param {number} width  max width for the optimised image
//  */
// export const uploadImage = async (file, width = 1280) => {
//   const response = await imagekit.upload({
//     file: file.buffer,
//     fileName: file.originalname,
//   });

//   return imagekit.url({
//     path: response.filePath,
//     transformation: [
//       { quality: 'auto' },
//       { format: 'webp' },
//       { width: String(width) },
//     ],
//   });
// };

// /**
//  * Upload any media (image or video) and return the raw URL.
//  */
// export const uploadMedia = async (file) => {
//   const response = await imagekit.upload({
//     file: file.buffer,
//     fileName: file.originalname,
//   });
//   return response.url;
// };

// export default imagekit;


import 'dotenv/config';
import ImageKit from 'imagekit';

// Created lazily on first use, so .env is always loaded by then
// and a missing key gives a clear message instead of crashing at startup.
let client;
const getImageKit = () => {
  if (!client) {
    const { IMAGEKIT_PUBLIC_KEY, IMAGEKIT_PRIVATE_KEY, IMAGEKIT_URL_ENDPOINT } =
      process.env;

    if (!IMAGEKIT_PUBLIC_KEY || !IMAGEKIT_PRIVATE_KEY || !IMAGEKIT_URL_ENDPOINT) {
      throw new Error(
        'ImageKit keys are missing. Set IMAGEKIT_PUBLIC_KEY, IMAGEKIT_PRIVATE_KEY and IMAGEKIT_URL_ENDPOINT in server/.env'
      );
    }

    client = new ImageKit({
      publicKey: IMAGEKIT_PUBLIC_KEY,
      privateKey: IMAGEKIT_PRIVATE_KEY,
      urlEndpoint: IMAGEKIT_URL_ENDPOINT,
    });
  }
  return client;
};

export const uploadImage = async (file, width = 1280) => {
  const imagekit = getImageKit();
  const response = await imagekit.upload({
    file: file.buffer,
    fileName: file.originalname,
  });

  return imagekit.url({
    path: response.filePath,
    transformation: [
      { quality: 'auto' },
      { format: 'webp' },
      { width: String(width) },
    ],
  });
};

export const uploadMedia = async (file) => {
  const response = await getImageKit().upload({
    file: file.buffer,
    fileName: file.originalname,
  });
  return response.url;
};

export default getImageKit;