/**
 * Where the files of the content are kept, each whole and as it was
 * uploaded. `put` keeps a file under the name given, beside a mark no
 * other has, so two of one name never share an address, and answers with
 * the URL it is read at; `remove` drops a file the store keeps, and leaves
 * a URL that is another's alone.
 */
export interface FileStore {
  put(name: string, file: File): Promise<string>;
  remove(url: string): Promise<void>;
}
