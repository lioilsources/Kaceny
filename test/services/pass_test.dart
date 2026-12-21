import 'package:flutter/foundation.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:kaceny/services/skin_store.dart';

void main() {
  group('Ol1n Pass', () {
    test('owns every pack while it lasts, and gives them back after', () {
      final store = SkinStore();
      final pass = ValueNotifier(false);
      var notified = 0;
      store
        ..addListener(() => notified++)
        ..attachPass(pass);
      expect(store.ownsPack(SkinStore.paidPacks.first), isFalse);
      expect(store.ownsEverything, isFalse);

      pass.value = true;
      expect(SkinStore.paidPacks.every(store.ownsPack), isTrue);
      // The all-packs card hides: nothing left to sell.
      expect(store.ownsEverything, isTrue);

      pass.value = false;
      expect(store.ownsPack(SkinStore.paidPacks.first), isFalse);
      expect(notified, greaterThanOrEqualTo(3));
    });

    test('Pass products are left to RevenueCat', () {
      expect(SkinStore.isPassProduct('com.ol1n.pass.lifetime.kaceny'), isTrue);
      expect(SkinStore.isPassProduct('pass_lifetime'), isTrue);
      expect(SkinStore.isPassProduct(SkinStore.productId('retro')), isFalse);
    });

    test('Restore purchases restores the Pass too', () async {
      final store = SkinStore();
      var passRestores = 0;
      store.attachPass(ValueNotifier(false), restore: () async => passRestores++);
      TestWidgetsFlutterBinding.ensureInitialized();
      await store.restore();
      expect(passRestores, 1);
    });
  });
}
