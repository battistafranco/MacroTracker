import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { MealEntry } from '../domain/macroquest.models';

const mealsUrl = '/api/meals';

/** The signed-in user's meal log, stored by the server. */
@Service()
export class MealLogApi {
  private readonly http = inject(HttpClient);

  list(): Observable<MealEntry[]> {
    return this.http.get<MealEntry[]>(mealsUrl);
  }

  save(meal: MealEntry): Observable<void> {
    return this.http.put<void>(`${mealsUrl}/${encodeURIComponent(meal.id)}`, meal);
  }

  /** Like `save`, but the browser finishes the request even if the page closes. */
  saveOnExit(meal: MealEntry): void {
    void fetch(`${mealsUrl}/${encodeURIComponent(meal.id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(meal),
      keepalive: true,
    });
  }

  clear(): Observable<void> {
    return this.http.delete<void>(mealsUrl);
  }
}
