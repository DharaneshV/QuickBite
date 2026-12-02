import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../environments/environment';
import { Order } from './orders.models';
import { OrdersService } from './orders.service';

describe('OrdersService', () => {
  let service: OrdersService;
  let httpMock: HttpTestingController;

  const sampleOrder: Order = {
    orderId: 101,
    userId: 2,
    customerName: 'Alex Morgan',
    customerEmail: 'alex@quickbite.com',
    orderDate: '2026-11-27T06:00:00Z',
    totalAmount: 19.99,
    status: 'Pending',
    items: [
      {
        orderItemId: 1,
        productId: 1,
        productName: 'Margherita Wood-Fired Pizza',
        imageUrl: null,
        quantity: 1,
        unitPrice: 12.99,
        lineTotal: 12.99,
      },
    ],
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(OrdersService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('fetches current customer orders from /api/orders/my', () => {
    service.getMyOrders().subscribe((res) => expect(res).toEqual([sampleOrder]));

    const req = httpMock.expectOne(`${environment.apiUrl}/orders/my`);
    expect(req.request.method).toBe('GET');
    req.flush([sampleOrder]);
  });

  it('fetches all orders with optional status filter', () => {
    service.getAllOrders().subscribe((res) => expect(res.length).toBe(1));
    const allReq = httpMock.expectOne(`${environment.apiUrl}/orders`);
    expect(allReq.request.method).toBe('GET');
    expect(allReq.request.params.has('status')).toBe(false);
    allReq.flush([sampleOrder]);

    service.getAllOrders('  Confirmed ').subscribe((res) => expect(res.length).toBe(1));
    const filteredReq = httpMock.expectOne(
      (r) => r.url === `${environment.apiUrl}/orders` && r.params.get('status') === 'Confirmed'
    );
    expect(filteredReq.request.method).toBe('GET');
    filteredReq.flush([sampleOrder]);
  });

  it('fetches order by id and updates order status', () => {
    service.getOrderById(101).subscribe((res) => expect(res.orderId).toBe(101));
    const getReq = httpMock.expectOne(`${environment.apiUrl}/orders/101`);
    expect(getReq.request.method).toBe('GET');
    getReq.flush(sampleOrder);

    service.updateOrderStatus(101, { status: 'Confirmed' }).subscribe((res) => {
      expect(res.status).toBe('Confirmed');
    });
    const putReq = httpMock.expectOne(`${environment.apiUrl}/orders/101/status`);
    expect(putReq.request.method).toBe('PUT');
    expect(putReq.request.body).toEqual({ status: 'Confirmed' });
    putReq.flush({ ...sampleOrder, status: 'Confirmed' });
  });
});
