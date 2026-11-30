import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import '../support/app_harness.dart';
import '../support/fake_marketplace.dart';
import '../support/fakes.dart';

Future<Harness> openApp(
  WidgetTester t, {
  FakeMarketplaceRepository? repo,
  String at = '/marketplace',
}) async {
  final h = Harness(
    auth: FakeAuthRepository(restored: fakeUser(name: 'Nia Wairimu')),
    marketplace: repo ?? FakeMarketplaceRepository(),
  );
  await h.pump(t);
  t.view.physicalSize = const Size(390, 3000);
  h.router.go(at);
  await t.pumpAndSettle();
  return h;
}

void main() {
  group('Marketplace home', () {
    testWidgets(
      'a member who is not a seller sees the promo, not My listings',
      (t) async {
        await openApp(t);
        expect(find.text('Wedding photography'), findsWidgets);
        expect(find.text('Photo'), findsWidgets);
        expect(find.text('Start selling on Atarah'), findsOneWidget);
        expect(find.text('My listings'), findsNothing);
      },
    );

    testWidgets('a seller sees the My listings pill and no promo', (t) async {
      await openApp(t, repo: FakeMarketplaceRepository(isSeller: true));
      expect(find.text('My listings'), findsOneWidget);
      expect(find.text('Start selling on Atarah'), findsNothing);
    });
  });

  group('Listing', () {
    testWidgets('shows the note under Request booking and sends a request', (
      t,
    ) async {
      final repo = FakeMarketplaceRepository();
      final h = await openApp(t, repo: repo, at: '/marketplace/listings/l-1');
      expect(h.path, '/marketplace/listings/l-1');
      expect(find.text('From KES 25,000'), findsWidgets);
      expect(find.text("What's included"), findsOneWidget);
      expect(
        find.text("You'll agree details and payment directly with the seller."),
        findsOneWidget,
      );
      await t.tap(find.text('Request booking'));
      await t.pumpAndSettle();
      await t.enterText(
        find.byType(TextField).first,
        'I need photos for a wedding in March.',
      );
      await t.tap(find.text('Send request'));
      await t.pumpAndSettle();
      expect(repo.requests, hasLength(1));
      expect(repo.requests.single.listingId, 'l-1');
      expect(find.text("Request sent · We'll notify you"), findsOneWidget);
    });

    testWidgets('the owner sees Edit listing instead of a request button', (
      t,
    ) async {
      final repo = FakeMarketplaceRepository()
        ..detail = listingDetail(isOwner: true);
      await openApp(t, repo: repo, at: '/marketplace/listings/l-1');
      expect(find.text('Edit listing'), findsOneWidget);
      expect(find.text('Request booking'), findsNothing);
    });
  });

  group('Create listing', () {
    testWidgets(
      'a member who is not a seller is shown the draft seller terms',
      (t) async {
        await openApp(t, at: '/marketplace/new');
        expect(find.text('Seller terms'), findsOneWidget);
        expect(find.text('Draft'), findsOneWidget);
        expect(find.textContaining('DRAFT PLACEHOLDER'), findsOneWidget);
        expect(find.text('Accept and continue'), findsOneWidget);
      },
    );

    testWidgets('a seller goes straight to step 1 of 4', (t) async {
      await openApp(
        t,
        repo: FakeMarketplaceRepository(isSeller: true),
        at: '/marketplace/new',
      );
      expect(find.textContaining('Step 1 of 4'), findsOneWidget);
      expect(find.text('Seller terms'), findsNothing);
      expect(find.text('Save draft'), findsOneWidget);
    });
  });

  group('My listings', () {
    testWidgets('a member who is not a seller is invited to create one', (
      t,
    ) async {
      await openApp(t, at: '/marketplace/mine');
      expect(find.text("You're not selling yet"), findsOneWidget);
    });

    testWidgets('a seller sees stats and their listings with a status pill', (
      t,
    ) async {
      await openApp(
        t,
        repo: FakeMarketplaceRepository(isSeller: true),
        at: '/marketplace/mine',
      );
      expect(find.text('Live'), findsWidgets);
      expect(find.text('Views in 30 days'), findsOneWidget);
      expect(find.text('Wedding photography'), findsOneWidget);
    });
  });
}
