import { TestBed } from '@angular/core/testing';
import { ProfileService } from './profile.service';

describe('ProfileService', () => {
  let service: ProfileService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(ProfileService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('returns null when no profile is stored and false for completeness', () => {
    expect(service.getProfile(10)).toBeNull();
    expect(service.isProfileComplete(10)).toBe(false);
  });

  it('saves trimmed profile data and marks profile as complete', () => {
    const saved = service.saveProfile(5, {
      fullName: '  Alex Morgan  ',
      phoneNumber: '  +1 555-0101 ',
      addressLine: ' 123 Oak Street ',
      city: ' Austin ',
      postalCode: ' 78701 ',
      deliveryNotes: '  Leave at door  ',
    });

    expect(saved.fullName).toBe('Alex Morgan');
    expect(saved.phoneNumber).toBe('+1 555-0101');
    expect(saved.addressLine).toBe('123 Oak Street');
    expect(saved.city).toBe('Austin');
    expect(saved.postalCode).toBe('78701');
    expect(saved.deliveryNotes).toBe('Leave at door');
    expect(saved.updatedAt).toBeTruthy();

    expect(service.getProfile(5)?.fullName).toBe('Alex Morgan');
    expect(service.isProfileComplete(5)).toBe(true);
  });

  it('returns false for completeness when required fields are blank', () => {
    service.saveProfile(7, {
      fullName: 'Alex Morgan',
      phoneNumber: '   ',
      addressLine: '123 Oak Street',
      city: 'Austin',
      postalCode: '78701',
    });

    expect(service.isProfileComplete(7)).toBe(false);
  });

  it('clears corrupted JSON from localStorage and returns null', () => {
    localStorage.setItem('quickbite_profile_9', '{bad-json');

    expect(service.getProfile(9)).toBeNull();
    expect(localStorage.getItem('quickbite_profile_9')).toBeNull();
  });
});
