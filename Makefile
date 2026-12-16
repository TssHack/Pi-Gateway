ASSETS = www/portal.html www/admin.html www/portal.js www/admin.js www/ui.css www/AradVF.woff2

panel: panel.cpp web.inc http.inc $(ASSETS)
	g++ -std=c++20 -O1 -Wall -Wextra -fstack-protector-strong -D_FORTIFY_SOURCE=2 panel.cpp -o panel -lmicrohttpd -lcrypto -ljson-c
	strip panel

.PHONY: test
test: $(ASSETS)
	g++ -std=c++20 -O0 privacy-test.cpp -o ./privacy-test -lmicrohttpd -lcrypto -ljson-c
	./privacy-test
