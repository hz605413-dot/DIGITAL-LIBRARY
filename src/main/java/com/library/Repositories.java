package com.library;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
interface BookRepository extends JpaRepository<Book,Long>{}
interface MemberRepository extends JpaRepository<Member,Long>{}
interface LoanRepository extends JpaRepository<Loan,Long>{}
interface PaymentRepository extends JpaRepository<Payment,Long>{}
interface BookmarkRepository extends JpaRepository<Bookmark,Long>{
 List<Bookmark> findByReaderKeyOrderBySavedAtDesc(String readerKey);
 void deleteByReaderKeyAndBook_Id(String readerKey, Long bookId);
}
