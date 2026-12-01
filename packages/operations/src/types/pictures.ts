/**
 * Where the pictures are kept: the people's photos, the events' pictures
 * and the home page's. `put` keeps a record's picture under a name no
 * other has, in the folder of its kind, and answers with the URL it is
 * read at; `remove` drops a picture the store keeps, and leaves a URL that
 * is another's alone.
 */
export interface PictureStore {
  put(folder: string, id: number, file: File): Promise<string>;
  remove(url: string): Promise<void>;
}
