import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { MenuInput, PresetMenu } from '../../../../contracts/menu-schema';

const menusUrl = '/api/menus';

/** Preset menus. Listing is open to every user; changes need an admin. */
@Service()
export class MenusApi {
  private readonly http = inject(HttpClient);

  /** Active menus, or every menu when `includeInactive` (admins only). */
  list(includeInactive = false): Observable<PresetMenu[]> {
    return this.http.get<PresetMenu[]>(menusUrl, {
      params: includeInactive ? { all: '1' } : {},
    });
  }

  create(menu: MenuInput): Observable<PresetMenu> {
    return this.http.post<PresetMenu>(menusUrl, menu);
  }

  update(id: string, menu: MenuInput): Observable<PresetMenu> {
    return this.http.put<PresetMenu>(`${menusUrl}/${encodeURIComponent(id)}`, menu);
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(`${menusUrl}/${encodeURIComponent(id)}`);
  }
}
