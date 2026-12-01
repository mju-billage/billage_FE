import { CameraRoll, type Album, type PhotoIdentifier } from '@react-native-camera-roll/camera-roll';
import type { PickedImage } from './imagePicker';

const PAGE_SIZE = 60;

export type GalleryAlbum = { id: string; title: string };

export type GalleryPage = {
  items: PhotoIdentifier[];
  endCursor?: string;
  hasNextPage: boolean;
};

/** 중복판단 키 — imagePicker.ts의 computeSourceKey와 같은 패턴, CameraRoll asset 모양에 맞춘 버전. */
function computeSourceKey(node: PhotoIdentifier['node']): string {
  if (node.id) {
    return `id:${node.id}`;
  }
  return `meta:${node.timestamp}:${node.image.fileSize ?? ''}:${node.image.width}:${node.image.height}`;
}

export function toPickedImage(node: PhotoIdentifier['node']): PickedImage {
  return {
    uri: node.image.uri,
    fileName: node.image.filename ?? `gallery-${node.timestamp}.jpg`,
    type: 'image/jpeg',
    size: node.image.fileSize ?? undefined,
    sourceKey: computeSourceKey(node),
  };
}

export async function getGalleryAlbums(): Promise<GalleryAlbum[]> {
  const albums = await CameraRoll.getAlbums({ assetType: 'Photos' });
  return albums.map((album: Album) => ({ id: album.title, title: album.title }));
}

/** albumTitle 이 없으면 전체(최근 항목)에서 가져온다. */
export async function getGalleryPhotos(
  albumTitle: string | undefined,
  after: string | undefined,
): Promise<GalleryPage> {
  const page = await CameraRoll.getPhotos({
    first: PAGE_SIZE,
    after,
    assetType: 'Photos',
    ...(albumTitle ? { groupTypes: 'Album', groupName: albumTitle } : {}),
  });
  return {
    items: page.edges,
    endCursor: page.page_info.end_cursor,
    hasNextPage: page.page_info.has_next_page,
  };
}
