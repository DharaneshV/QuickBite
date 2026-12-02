import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../environments/environment';
import { Brand, Category } from './catalog.models';
import { CatalogService } from './catalog.service';

describe('CatalogService', () => {
  let service: CatalogService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CatalogService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('handles category CRUD endpoints', () => {
    const sampleCategory: Category = {
      categoryId: 1,
      name: 'Pizzas',
      description: 'Wood-fired pizzas',
      productCount: 2,
    };

    service.getCategories().subscribe((res) => expect(res).toEqual([sampleCategory]));
    const listReq = httpMock.expectOne(`${environment.apiUrl}/categories`);
    expect(listReq.request.method).toBe('GET');
    listReq.flush([sampleCategory]);

    service.getCategory(1).subscribe((res) => expect(res).toEqual(sampleCategory));
    const getReq = httpMock.expectOne(`${environment.apiUrl}/categories/1`);
    expect(getReq.request.method).toBe('GET');
    getReq.flush(sampleCategory);

    service.createCategory({ name: 'Pizzas', description: 'Wood-fired pizzas' }).subscribe((res) => {
      expect(res.categoryId).toBe(1);
    });
    const postReq = httpMock.expectOne(`${environment.apiUrl}/categories`);
    expect(postReq.request.method).toBe('POST');
    postReq.flush(sampleCategory);

    service.updateCategory(1, { name: 'Artisan Pizzas', description: null }).subscribe((res) => {
      expect(res.name).toBe('Artisan Pizzas');
    });
    const putReq = httpMock.expectOne(`${environment.apiUrl}/categories/1`);
    expect(putReq.request.method).toBe('PUT');
    putReq.flush({ ...sampleCategory, name: 'Artisan Pizzas' });

    service.deleteCategory(1).subscribe();
    const delReq = httpMock.expectOne(`${environment.apiUrl}/categories/1`);
    expect(delReq.request.method).toBe('DELETE');
    delReq.flush(null);
  });

  it('handles brand CRUD endpoints', () => {
    const sampleBrand: Brand = {
      brandId: 3,
      name: 'Artisan Crust',
      productCount: 4,
    };

    service.getBrands().subscribe((res) => expect(res).toEqual([sampleBrand]));
    const listReq = httpMock.expectOne(`${environment.apiUrl}/brands`);
    expect(listReq.request.method).toBe('GET');
    listReq.flush([sampleBrand]);

    service.getBrand(3).subscribe((res) => expect(res).toEqual(sampleBrand));
    const getReq = httpMock.expectOne(`${environment.apiUrl}/brands/3`);
    expect(getReq.request.method).toBe('GET');
    getReq.flush(sampleBrand);

    service.createBrand({ name: 'Artisan Crust' }).subscribe((res) => expect(res.brandId).toBe(3));
    const postReq = httpMock.expectOne(`${environment.apiUrl}/brands`);
    expect(postReq.request.method).toBe('POST');
    postReq.flush(sampleBrand);

    service.updateBrand(3, { name: 'Artisan Bake' }).subscribe((res) => {
      expect(res.name).toBe('Artisan Bake');
    });
    const putReq = httpMock.expectOne(`${environment.apiUrl}/brands/3`);
    expect(putReq.request.method).toBe('PUT');
    putReq.flush({ ...sampleBrand, name: 'Artisan Bake' });

    service.deleteBrand(3).subscribe();
    const delReq = httpMock.expectOne(`${environment.apiUrl}/brands/3`);
    expect(delReq.request.method).toBe('DELETE');
    delReq.flush(null);
  });
});
