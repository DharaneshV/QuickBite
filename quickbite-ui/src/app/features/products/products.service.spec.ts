import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../environments/environment';
import { Product } from './products.models';
import { ProductsService } from './products.service';

describe('ProductsService', () => {
  let service: ProductsService;
  let httpMock: HttpTestingController;

  const sampleProduct: Product = {
    productId: 10,
    name: 'Margherita Wood-Fired Pizza',
    description: 'Classic tomato and mozzarella',
    price: 12.99,
    imageUrl: '/images/Margherita Wood-Fired Pizza.jpg',
    categoryId: 1,
    categoryName: 'Pizzas',
    brandId: 2,
    brandName: 'Artisan Crust',
    packaging: '12-inch Box',
    stockQuantity: 25,
    isAvailable: true,
    createdAt: '2026-11-27T06:00:00Z',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ProductsService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('fetches products without query params when no filter is provided', () => {
    service.getProducts().subscribe((res) => expect(res).toEqual([sampleProduct]));

    const req = httpMock.expectOne(`${environment.apiUrl}/products`);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.keys().length).toBe(0);
    req.flush([sampleProduct]);
  });

  it('applies search, categoryId, brandId, and availableOnly query params', () => {
    service
      .getProducts({
        search: '  pizza ',
        categoryId: 1,
        brandId: 2,
        availableOnly: true,
      })
      .subscribe((res) => expect(res.length).toBe(1));

    const req = httpMock.expectOne(
      (r) =>
        r.url === `${environment.apiUrl}/products` &&
        r.params.get('search') === 'pizza' &&
        r.params.get('categoryId') === '1' &&
        r.params.get('brandId') === '2' &&
        r.params.get('availableOnly') === 'true'
    );
    expect(req.request.method).toBe('GET');
    req.flush([sampleProduct]);
  });

  it('handles getProduct, createProduct, updateProduct, updateStock, and deleteProduct', () => {
    service.getProduct(10).subscribe((res) => expect(res.productId).toBe(10));
    const getReq = httpMock.expectOne(`${environment.apiUrl}/products/10`);
    expect(getReq.request.method).toBe('GET');
    getReq.flush(sampleProduct);

    const payload = {
      name: sampleProduct.name,
      description: sampleProduct.description,
      price: sampleProduct.price,
      imageUrl: sampleProduct.imageUrl,
      categoryId: sampleProduct.categoryId,
      brandId: sampleProduct.brandId,
      packaging: sampleProduct.packaging,
      stockQuantity: sampleProduct.stockQuantity,
      isAvailable: true,
    };

    service.createProduct(payload).subscribe((res) => expect(res.name).toBe(sampleProduct.name));
    const postReq = httpMock.expectOne(`${environment.apiUrl}/products`);
    expect(postReq.request.method).toBe('POST');
    postReq.flush(sampleProduct);

    service.updateProduct(10, payload).subscribe((res) => expect(res.productId).toBe(10));
    const putReq = httpMock.expectOne(`${environment.apiUrl}/products/10`);
    expect(putReq.request.method).toBe('PUT');
    putReq.flush(sampleProduct);

    service.updateStock(10, { stockQuantity: 5, isAvailable: true }).subscribe((res) => {
      expect(res.stockQuantity).toBe(5);
    });
    const patchReq = httpMock.expectOne(`${environment.apiUrl}/products/10/stock`);
    expect(patchReq.request.method).toBe('PATCH');
    expect(patchReq.request.body).toEqual({ stockQuantity: 5, isAvailable: true });
    patchReq.flush({ ...sampleProduct, stockQuantity: 5 });

    service.deleteProduct(10).subscribe();
    const delReq = httpMock.expectOne(`${environment.apiUrl}/products/10`);
    expect(delReq.request.method).toBe('DELETE');
    delReq.flush(null);
  });
});
