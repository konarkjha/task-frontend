import { Injectable } from "@angular/core";
import {
  HttpClient,
  HttpErrorResponse,
  HttpHeaders,
  HttpResponse
} from "@angular/common/http";
import { Observable, throwError } from "rxjs";
import { catchError, map } from "rxjs/operators";

/**
 * Drop-in replacement for the old @angular/http API (removed in Angular 9), built on HttpClient,
 * so the existing services keep their `Http`, `Headers`, `res.json()` and `error._body` code.
 */
export class Headers {
  private store = new Map<string, string[]>();

  constructor(init?: { [name: string]: string }) {
    if (init) {
      Object.keys(init).forEach(k => this.set(k, init[k]));
    }
  }

  append(name: string, value: string) {
    const list = this.store.get(name) || [];
    list.push(value);
    this.store.set(name, list);
  }

  set(name: string, value: string) {
    this.store.set(name, [value]);
  }

  get(name: string): string | null {
    const list = this.store.get(name);
    return list && list.length ? list[0] : null;
  }

  keys(): string[] {
    return Array.from(this.store.keys());
  }

  values(): string[][] {
    return Array.from(this.store.values());
  }

  toHttpHeaders(): HttpHeaders {
    let h = new HttpHeaders();
    this.store.forEach((vals, key) => (h = h.set(key, vals)));
    return h;
  }
}

export class Response {
  constructor(public status: number, public _body: string) {}

  json(): any {
    return this._body ? JSON.parse(this._body) : null;
  }

  text(): string {
    return this._body;
  }
}

interface RequestOptions {
  headers?: Headers;
}

@Injectable({ providedIn: "root" })
export class Http {
  constructor(private client: HttpClient) {}

  get(url: string, options?: RequestOptions): Observable<Response> {
    return this.request("GET", url, undefined, options);
  }

  post(url: string, body: any, options?: RequestOptions): Observable<Response> {
    return this.request("POST", url, body, options);
  }

  put(url: string, body: any, options?: RequestOptions): Observable<Response> {
    return this.request("PUT", url, body, options);
  }

  delete(url: string, options?: RequestOptions): Observable<Response> {
    return this.request("DELETE", url, undefined, options);
  }

  private request(method: string, url: string, body: any, options?: RequestOptions): Observable<Response> {
    return this.client
      .request(method, url, {
        body,
        headers: options && options.headers ? options.headers.toHttpHeaders() : undefined,
        observe: "response",
        responseType: "text"
      })
      .pipe(
        map((res: HttpResponse<string>) => new Response(res.status, res.body || "")),
        catchError((err: HttpErrorResponse) =>
          throwError(
            () => new Response(err.status, typeof err.error === "string" ? err.error : JSON.stringify(err.error || {}))
          )
        )
      );
  }
}
