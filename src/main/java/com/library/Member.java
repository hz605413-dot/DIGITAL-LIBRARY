package com.library; import jakarta.persistence.*;
@Entity @Table(name="members") public class Member {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
 @Column(nullable=false) public String fullName; @Column(unique=true) public String email;
 public String phone; public String address; public String memberCode; public Member(){}
}
